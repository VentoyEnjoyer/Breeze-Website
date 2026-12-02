(function () {
  let engine = null;
  let pendingCommands = [];
  let pendingOutput = [];
  let handler = null;

  function emit(text) {
    if (handler) {
      handler({ data: text });
    } else {
      pendingOutput.push(text);
    }
  }

  window.engineWorker = {
    set onmessage(fn) {
      handler = fn;
      while (handler && pendingOutput.length > 0) {
        handler({ data: pendingOutput.shift() });
      }
    },
    get onmessage() {
      return handler;
    },
    postMessage: function (cmd) {
      if (!engine) {
        pendingCommands.push(cmd);
        return;
      }
      engine.ccall('uci_send', null, ['string'], [cmd]);
    }
  };

  BreezeEngine({
    locateFile: function (path) {
      if (path === 'breeze.data') {
        return 'https://github.com/VentoyEnjoyer/Breeze-Website/releases/download/data/breeze.data';
      }
      return path;
    },
    setStatus: function (text) {
      if (text) emit('__STATUS__:' + text);
    },
    print: function (text) {
      emit(text);
    },
    printErr: function (text) {
      emit('ERR: ' + text);
    }
  }).then(function (instance) {
    engine = instance;
    emit('__ENGINE_READY__');
    while (pendingCommands.length > 0) {
      engine.ccall('uci_send', null, ['string'], [pendingCommands.shift()]);
    }
  }).catch(function (err) {
    emit('WASM_ERR: ' + err);
  });
})();
