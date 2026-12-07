"use strict";

const heroDownload = document.querySelector("#hero-download");
const mobileActions = document.querySelector(".mobile-actions");
const progress = document.querySelector(".reading-progress span");
const toast = document.querySelector(".toast");
const lightbox = document.querySelector(".lightbox");
const stage = lightbox.querySelector(".lightbox-stage");
const preview = lightbox.querySelector(".lightbox-image");
const previewCaption = lightbox.querySelector(".lightbox-caption");
const zoomButton = lightbox.querySelector("[data-zoom]");
const copyModal = document.querySelector(".copy-modal");
const copyAddress = document.querySelector("#copy-address");
const pageRegions = [document.querySelector(".site-header"), document.querySelector(".paper"), mobileActions];
const inviteUrl = heroDownload.getAttribute("href");

let busyFrame = false;
let toastTimer;
let activeModal;
let modalTrigger;

function updateScrollUI() {
  const pageHeight = document.documentElement.scrollHeight - window.innerHeight;
  const scrolled = pageHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / pageHeight)) : 0;
  progress.style.transform = `scaleX(${scrolled})`;
  mobileActions.hidden = heroDownload.getBoundingClientRect().bottom >= 0 && !mobileActions.contains(document.activeElement);
  busyFrame = false;
}

function scheduleScrollUI() {
  if (!busyFrame) {
    busyFrame = true;
    window.requestAnimationFrame(updateScrollUI);
  }
}

window.addEventListener("scroll", scheduleScrollUI, { passive: true });
window.addEventListener("resize", scheduleScrollUI);
window.addEventListener("load", scheduleScrollUI);
document.querySelector(".reward-rules").addEventListener("toggle", scheduleScrollUI);
scheduleScrollUI();

function showToast(message) {
  window.clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add("is-visible");
  toastTimer = window.setTimeout(() => {
    toast.classList.remove("is-visible");
    toast.textContent = "";
  }, 2300);
}

function openModal(modal, trigger, focusTarget) {
  activeModal = modal;
  modalTrigger = trigger;
  document.documentElement.classList.add("modal-open");
  pageRegions.forEach((region) => { region.inert = true; });
  modal.hidden = false;
  focusTarget.focus({ preventScroll: true });
}

function closeModal() {
  activeModal.hidden = true;
  activeModal = null;
  document.documentElement.classList.remove("modal-open");
  pageRegions.forEach((region) => { region.inert = false; });
  modalTrigger.focus({ preventScroll: true });
  modalTrigger = null;
}

function legacyCopy(text, trigger) {
  const buffer = document.createElement("textarea");
  buffer.className = "copy-buffer";
  buffer.value = text;
  buffer.readOnly = true;
  buffer.tabIndex = -1;
  document.body.append(buffer);
  buffer.focus({ preventScroll: true });
  buffer.select();
  buffer.setSelectionRange(0, buffer.value.length);
  try {
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    buffer.remove();
    trigger.focus({ preventScroll: true });
  }
}

async function copyInvite(event) {
  const trigger = event.currentTarget;
  if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      showToast("邀请链接已复制");
      return;
    } catch {
      // Some in-app browsers restrict the Clipboard API.
    }
  }

  if (activeModal) return;
  if (legacyCopy(inviteUrl, trigger)) {
    showToast("邀请链接已复制");
    return;
  }

  copyAddress.value = inviteUrl;
  openModal(copyModal, trigger, copyAddress);
  copyAddress.select();
}

document.querySelectorAll("[data-copy]").forEach((button) => button.addEventListener("click", copyInvite));

function setZoom(zoomed) {
  stage.classList.toggle("is-zoomed", zoomed);
  zoomButton.setAttribute("aria-pressed", String(zoomed));
  zoomButton.textContent = zoomed ? "适应屏幕" : "放大查看";
  stage.tabIndex = zoomed ? 0 : -1;
  stage.scrollTop = 0;
  stage.scrollLeft = 0;
}

function openPreview(event) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const link = event.currentTarget;
  const image = link.querySelector("img");
  preview.src = image.currentSrc || image.src;
  preview.alt = image.alt;
  preview.style.setProperty("--natural-width", `${image.naturalWidth || image.width}px`);
  previewCaption.textContent = link.parentElement.querySelector("figcaption span").textContent;
  setZoom(false);
  openModal(lightbox, link, lightbox.querySelector("[data-close]"));
}

document.querySelectorAll("[data-lightbox]").forEach((link) => link.addEventListener("click", openPreview));
zoomButton.addEventListener("click", () => setZoom(!stage.classList.contains("is-zoomed")));
preview.addEventListener("click", () => setZoom(!stage.classList.contains("is-zoomed")));
document.querySelectorAll("[data-close]").forEach((button) => button.addEventListener("click", closeModal));
[lightbox, copyModal].forEach((modal) => {
  modal.addEventListener("click", (event) => {
    if (event.target === modal || event.target === stage) closeModal();
  });
});

document.addEventListener("keydown", (event) => {
  if (!activeModal) return;
  if (event.key === "Escape") {
    event.preventDefault();
    closeModal();
  }
  if (event.key === "Tab") {
    const controls = activeModal.querySelectorAll("button, input, [tabindex='0']");
    const edge = event.shiftKey ? controls[0] : controls[controls.length - 1];
    if (document.activeElement === edge) {
      event.preventDefault();
      (event.shiftKey ? controls[controls.length - 1] : controls[0]).focus();
    }
  }
});
