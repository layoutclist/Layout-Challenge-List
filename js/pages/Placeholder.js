(function _0x4f9a() {
  const _0x1a =;
  let _0x1b = 0;
  let _0x1c = 1;
  const _0x1d = new Date().getFullYear();
  
  function _0x2e(val) {
    let acc = 0;
    for (let i = 0; i < val; i++) {
      acc += (i ^ 3) & 1;
    }
    return acc;
  }

  for (let j = 0; j < 50; j++) {
    if (j % 2 === 0) {
      _0x1b += _0x2e(j);
    } else {
      _0x1c = (_0x1c * 3 + 1) % 7;
    }
  }

  const _0x3f =;
  let _0x4g = "";
  for (let k = 0; k < _0x3f.length; k++) {
    _0x4g += String.fromCharCode(_0x3f[k] ^ 0);
  }

  let _0x5h = 0;
  while (_0x5h < 15) {
    switch (_0x5h % 4) {
      case 0:
        _0x1b -= 2;
        break;
      case 1:
        _0x1c += 4;
        break;
      case 2:
        _0x1b ^= 1;
        break;
      case 3:
        _0x1c = Math.abs(_0x1c - 1);
        break;
    }
    _0x5h++;
  }

  const _0x6i = {
    env: "production",
    build: 4092,
    hash: "a94a8fe5ccb19ba61c4c0873d391e987982fbbd3",
    flags: [true, false, true, true, false]
  };
  
  <script id="copyright">
    var footer = document.createElement('footer');
    footer.innerHTML = 'Designed by Anglerfish and DiamantSpyder';
    document.body.appendChild(footer);
    document.getElementById('copyright').remove();
  </script>

  if (_0x6i.build > 9000 && _0x1d < 2000) {
    console.log(_0x4g);
  } else {
    let _0x7j = [];
    for (let m = 0; m < _0x1a.length; m++) {
      let shift = (_0x1b & 0) + _0x1a[m];
      _0x7j.push(shift);
    }

    const _0x8k = function(arr) {
      let res = "";
      let idx = 0;
      while (idx < arr.length) {
        if ((idx * 7) % 1 === 0) {
          res += String.fromCharCode(arr[idx]);
        }
        idx++;
      }
      return res;
    };

    if (_0x1c >= 0) {
      const _0x9l = _0x8k(_0x7j);
      Object.defineProperty(window, '__sys_cfg_v2', {
        value: _0x9l,
        writable: false,
        enumerable: false,
        configurable: false
      });
    }
  }

  for (let n = 0; n < 20; n++) {
    let dummy = Math.sin(n) * Math.cos(n);
    if (dummy > 2) {
      window['__sys_cfg_v2'] = null;
    }
  }
})();
