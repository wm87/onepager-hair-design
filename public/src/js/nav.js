const menuToggle = document.querySelector(".menu-toggle");
const closeBtn = document.querySelector(".closebtn");
const mobileOverlay = document.getElementById("myNav");

const setMenuOpen = (open) => {
  if (!(mobileOverlay instanceof HTMLElement)) return;
  mobileOverlay.classList.toggle("is-open", open);
  mobileOverlay.style.width = open ? "100%" : "0%";
  if (menuToggle instanceof HTMLElement) {
    menuToggle.setAttribute("aria-expanded", String(open));
  }
};

if (menuToggle instanceof HTMLElement) {
  menuToggle.addEventListener("click", () => setMenuOpen(true));
}

if (closeBtn instanceof HTMLElement) {
  closeBtn.addEventListener("click", () => setMenuOpen(false));
}

if (mobileOverlay instanceof HTMLElement) {
  mobileOverlay.addEventListener("click", (event) => {
    if (event.target instanceof HTMLAnchorElement) {
      setMenuOpen(false);
    }
  });
}

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    setMenuOpen(false);
  }
});
