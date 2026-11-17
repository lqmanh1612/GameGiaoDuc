mergeInto(LibraryManager.library, {
  PracticeReturnToSet: function (url) {
    var target = new URL(UTF8ToString(url), window.location.href);
    if (target.origin === window.location.origin && target.pathname === '/practice/') {
      window.location.assign(target.href);
    }
  }
});
