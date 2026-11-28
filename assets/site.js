/* BrainsConnected: small shared behavior for every page except the museum exhibits.
   Bootstrap (assets/bootstrap/bootstrap.bundle.min.js) runs the menu, the Resources tabs, and pop up windows.
   This file adds one thing Bootstrap does not do on its own:
   Opening a pop up window from the address. Visiting a page with #<id> of a Bootstrap modal in the address
   (for example index.html#brain-data-policy) opens that window, so it has a link people can share. */
document.addEventListener('DOMContentLoaded', function () {
  var id = location.hash.slice(1);
  var el = id && document.getElementById(id);
  if (el && el.classList.contains('modal') && window.bootstrap) bootstrap.Modal.getOrCreateInstance(el).show();
});
