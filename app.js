"use strict";

const RENDER_SIZE = 1024;

const PRESETS = {
  classic: {
    dots: "square",
    plate: 0,
    ink: "#000000",
    paper: "#ffffff",
    transparent: true,
    gradient: false,
    gradientType: "linear",
    angle: 40,
    ink2: "#9c3d22",
    corner: "square",
    pupil: "square",
    match: true,
    finder: "#000000",
  },
  rounded: {
    dots: "rounded",
    plate: 10,
    ink: "#000000",
    paper: "#ffffff",
    transparent: true,
    gradient: false,
    gradientType: "linear",
    angle: 40,
    ink2: "#9c3d22",
    corner: "extra-rounded",
    pupil: "dot",
    match: true,
    finder: "#000000",
  },
  dots: {
    dots: "dots",
    plate: 18,
    ink: "#1e2a4a",
    paper: "#f4f7fb",
    transparent: true,
    gradient: false,
    gradientType: "linear",
    angle: 40,
    ink2: "#9c3d22",
    corner: "dot",
    pupil: "dot",
    match: true,
    finder: "#1e2a4a",
  },
  copper: {
    dots: "classy-rounded",
    plate: 14,
    ink: "#9c3d22",
    paper: "#faf6f1",
    transparent: true,
    gradient: true,
    gradientType: "linear",
    angle: 28,
    ink2: "#1c1915",
    corner: "extra-rounded",
    pupil: "dot",
    match: true,
    finder: "#9c3d22",
  },
  night: {
    dots: "square",
    plate: 0,
    ink: "#ffffff",
    paper: "#000000",
    transparent: true,
    gradient: false,
    gradientType: "linear",
    angle: 40,
    ink2: "#9c3d22",
    corner: "square",
    pupil: "square",
    match: true,
    finder: "#ffffff",
  },
};

const form = document.getElementById("controls");
const payload = document.getElementById("payload");
const count = document.getElementById("count");
const ecc = document.getElementById("ecc");
const plate = document.getElementById("plate");
const plateOut = document.getElementById("plate-out");
const quiet = document.getElementById("quiet");
const quietOut = document.getElementById("quiet-out");
const ink = document.getElementById("ink");
const inkHex = document.getElementById("ink-hex");
const paper = document.getElementById("paper");
const paperHex = document.getElementById("paper-hex");
const paperField = document.getElementById("paper-field");
const transparent = document.getElementById("transparent");
const gradient = document.getElementById("gradient");
const gradientFields = document.getElementById("gradient-fields");
const gradientType = document.getElementById("gradient-type");
const angle = document.getElementById("angle");
const angleOut = document.getElementById("angle-out");
const angleField = document.getElementById("angle-field");
const ink2 = document.getElementById("ink2");
const ink2Hex = document.getElementById("ink2-hex");
const corner = document.getElementById("corner");
const pupil = document.getElementById("pupil");
const matchFinder = document.getElementById("match-finder");
const finder = document.getElementById("finder");
const finderHex = document.getElementById("finder-hex");
const finderField = document.getElementById("finder-field");
const logoInput = document.getElementById("logo");
const logoLabel = document.getElementById("logo-label");
const clearLogoBtn = document.getElementById("clear-logo");
const logoTools = document.getElementById("logo-tools");
const logoSize = document.getElementById("logo-size");
const logoSizeOut = document.getElementById("logo-size-out");
const logoPad = document.getElementById("logo-pad");
const logoPadOut = document.getElementById("logo-pad-out");
const preview = document.getElementById("preview");
const mount = document.getElementById("mount");
const empty = document.getElementById("empty");
const caption = document.getElementById("caption");
const status = document.getElementById("status");
const pngBtn = document.getElementById("download-png");
const svgBtn = document.getElementById("download-svg");
const copyBtn = document.getElementById("copy-png");
const profileName = document.getElementById("profile-name");
const profileSave = document.getElementById("profile-save");
const profileList = document.getElementById("profile-list");

const PROFILE_KEY = "nobs-qr-profiles";
const PROFILE_LIMIT = 10;

let qr = null;
let logoUrl = null;
let logoName = "";
let frame = 0;
let copyTimer = 0;
let activeProfileId = null;
let pngBlob = null;
let pngGeneration = 0;

function selected(name) {
  const el = form.querySelector(`input[name="${name}"]:checked`);
  return el ? el.value : "";
}

function setRadio(name, value) {
  const el = form.querySelector(`input[name="${name}"][value="${value}"]`);
  if (el) el.checked = true;
}

function normalizeHex(value) {
  const raw = String(value).trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(raw)) {
    return "#" + raw.split("").map((ch) => ch + ch).join("").toLowerCase();
  }
  if (/^[0-9a-fA-F]{6}$/.test(raw)) return "#" + raw.toLowerCase();
  return null;
}

function setColor(colorInput, hexInput, value) {
  const next = normalizeHex(value);
  if (!next) return;
  colorInput.value = next;
  hexInput.value = next.toUpperCase();
}

function bindHex(colorInput, hexInput) {
  colorInput.addEventListener("input", () => {
    hexInput.value = colorInput.value.toUpperCase();
  });
  hexInput.addEventListener("input", () => {
    const next = normalizeHex(hexInput.value);
    if (next) colorInput.value = next;
  });
  hexInput.addEventListener("blur", () => {
    const next = normalizeHex(hexInput.value);
    hexInput.value = (next || colorInput.value).toUpperCase();
    if (next) colorInput.value = next;
  });
}

function clearPreset() {
  document.querySelectorAll(".preset").forEach((btn) => {
    btn.classList.remove("is-on");
    btn.setAttribute("aria-pressed", "false");
  });
}

function markPreset(name) {
  document.querySelectorAll(".preset").forEach((btn) => {
    const on = btn.dataset.preset === name;
    btn.classList.toggle("is-on", on);
    btn.setAttribute("aria-pressed", on ? "true" : "false");
  });
}

function applyPreset(name) {
  const preset = PRESETS[name];
  if (!preset) return;
  setRadio("dots", preset.dots);
  plate.value = String(preset.plate);
  setColor(ink, inkHex, preset.ink);
  setColor(paper, paperHex, preset.paper);
  transparent.checked = Boolean(preset.transparent);
  activeProfileId = null;
  renderProfiles();
  gradient.checked = preset.gradient;
  gradientType.value = preset.gradientType;
  angle.value = String(preset.angle);
  setColor(ink2, ink2Hex, preset.ink2);
  corner.value = preset.corner;
  pupil.value = preset.pupil;
  matchFinder.checked = preset.match;
  setColor(finder, finderHex, preset.finder);
  markPreset(name);
  cancelAnimationFrame(frame);
  render();
}

function inkPaint() {
  const color = ink.value;
  if (!gradient.checked) return { color, gradient: undefined };
  return {
    color,
    gradient: {
      type: gradientType.value,
      rotation: (Number(angle.value) * Math.PI) / 180,
      colorStops: [
        { offset: 0, color },
        { offset: 1, color: ink2.value },
      ],
    },
  };
}

function buildOptions(data) {
  const paint = inkPaint();
  const finderPaint = matchFinder.checked
    ? { color: undefined, gradient: undefined }
    : { color: finder.value, gradient: undefined };
  return {
    width: RENDER_SIZE,
    height: RENDER_SIZE,
    type: "svg",
    data,
    margin: Number(quiet.value),
    shape: "square",
    image: logoUrl || "",
    qrOptions: {
      errorCorrectionLevel: ecc.value,
    },
    imageOptions: {
      saveAsBlob: false,
      hideBackgroundDots: true,
      imageSize: Number(logoSize.value) / 100,
      margin: Number(logoPad.value),
      crossOrigin: logoUrl && logoUrl.startsWith("http") ? "anonymous" : undefined,
    },
    dotsOptions: {
      type: selected("dots") || "square",
      roundSize: false,
      color: paint.color,
      gradient: paint.gradient,
    },
    backgroundOptions: {
      color: transparent.checked ? "transparent" : paper.value,
      round: Number(plate.value) / 100,
    },
    cornersSquareOptions: {
      type: corner.value || undefined,
      color: finderPaint.color,
      gradient: finderPaint.gradient,
    },
    cornersDotOptions: {
      type: pupil.value || undefined,
      color: finderPaint.color,
      gradient: finderPaint.gradient,
    },
  };
}

function setStatus(message, tone) {
  const nextTone = tone || "";
  if (status.textContent === message && status.dataset.tone === nextTone) return;
  status.textContent = message;
  status.dataset.tone = nextTone;
}

function setDownloads(enabled) {
  pngBtn.disabled = !enabled;
  svgBtn.disabled = !enabled;
  copyBtn.disabled = !enabled;
}

function captionFor(data) {
  if (!data) return "";
  const line = data.replace(/\s+/g, " ").trim();
  return line.length > 72 ? line.slice(0, 72) + "…" : line;
}

function friendlyError(err) {
  const message = String((err && err.message) || err || "");
  if (message.includes("code length overflow")) return "Too long.";
  return "Couldn’t build this.";
}

function plateCap() {
  const inset = Math.max(0, Number(quiet.value) - 8);
  const radiusCap = inset / (1 - Math.SQRT1_2);
  return Math.max(0, Math.min(100, Math.floor((radiusCap / (RENDER_SIZE / 2)) * 100)));
}

function syncUi() {
  const cap = plateCap();
  plate.max = String(cap);
  if (Number(plate.value) > cap) {
    plate.value = String(cap);
    clearPreset();
  }
  plateOut.textContent = plate.value;
  quietOut.textContent = quiet.value;
  angleOut.textContent = angle.value + "°";
  logoSizeOut.textContent = logoSize.value + "%";
  logoPadOut.textContent = logoPad.value;
  gradientFields.hidden = !gradient.checked;
  angleField.hidden = !gradient.checked || gradientType.value === "radial";
  finderField.hidden = matchFinder.checked;
  paper.disabled = transparent.checked;
  paperHex.disabled = transparent.checked;
  paperField.classList.toggle("is-dim", transparent.checked);
  finder.disabled = matchFinder.checked;
  finderHex.disabled = matchFinder.checked;
  const hasLogo = Boolean(logoUrl);
  logoTools.hidden = !hasLogo;
  clearLogoBtn.hidden = !hasLogo;
  logoLabel.textContent = hasLogo ? logoName : "Add a logo";
  preview.classList.toggle("is-clear", transparent.checked);
  const data = payload.value;
  count.textContent = data.length === 1 ? "1 character" : data.length + " characters";
  caption.textContent = captionFor(data);
}

function render() {
  syncUi();
  const data = payload.value;
  if (!data) {
    mount.hidden = true;
    empty.hidden = false;
    setDownloads(false);
    setStatus("", "");
    return;
  }

  const options = buildOptions(data);
  try {
    if (!qr) {
      qr = new QRCodeStyling(options);
      qr.append(mount);
    } else {
      qr.update(options);
    }
    const svg = mount.querySelector("svg");
    if (svg) {
      svg.setAttribute("role", "img");
      svg.setAttribute("aria-label", "QR code");
    }
    mount.hidden = false;
    empty.hidden = true;
    setDownloads(true);
    setStatus("", "");
    primePng();
  } catch (err) {
    mount.hidden = true;
    empty.hidden = false;
    setDownloads(false);
    setStatus(friendlyError(err), "error");
  }
}

function schedule() {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(render);
}

function shrinkRaster(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const max = 320;
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      canvas.getContext("2d").drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = () => reject(new Error("image"));
    img.src = dataUrl;
  });
}

function readLogo(file) {
  const isSvg = file.type === "image/svg+xml" || /\.svg$/i.test(file.name);
  if (!file.type.startsWith("image/") && !isSvg) {
    setStatus("That file isn’t an image.", "error");
    logoInput.value = "";
    return;
  }
  if (file.size > 8 * 1024 * 1024) {
    setStatus("Use a logo under 8 MB.", "error");
    logoInput.value = "";
    return;
  }
  const reader = new FileReader();
  reader.onload = async () => {
    try {
      logoUrl = isSvg ? reader.result : await shrinkRaster(reader.result);
      logoName = file.name;
      if (ecc.value === "L" || ecc.value === "M") ecc.value = "H";
      clearActiveProfile();
      render();
    } catch (err) {
      logoUrl = null;
      logoName = "";
      logoInput.value = "";
      render();
      setStatus("Couldn’t read that image.", "error");
    }
  };
  reader.onerror = () => setStatus("Couldn’t read that image.", "error");
  reader.readAsDataURL(file);
}

function fileStem() {
  const text = payload.value.trim();
  try {
    const host = new URL(text).hostname.replace(/^www\./, "");
    const clean = host.replace(/[^a-z0-9.-]+/gi, "");
    if (clean) return clean.slice(0, 40);
  } catch (err) {
    // The payload is not a URL, so the file name comes from the text itself.
  }
  const slug = text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
  return (slug || "qrcode").slice(0, 40);
}

function dropPngCache() {
  // The library builds its PNG canvas once and then keeps returning it.
  // The SVG on the page is replaced on every change, so the canvas has to be too.
  if (!qr) return;
  qr._domCanvas = null;
  qr._nodeCanvas = null;
  qr._canvasDrawingPromise = null;
}

async function save(extension) {
  if (!qr || pngBtn.disabled) return;
  try {
    if (extension === "png") dropPngCache();
    await qr.download({ name: fileStem(), extension });
  } catch (err) {
    setStatus("Couldn’t build the file.", "error");
  }
}

function primePng() {
  pngBlob = null;
  const generation = ++pngGeneration;
  if (!qr) return;
  copyBtn.disabled = true;
  dropPngCache();
  qr.getRawData("png").then((blob) => {
    if (generation !== pngGeneration || !blob) return;
    const img = new Image();
    const url = URL.createObjectURL(blob);
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth || RENDER_SIZE;
      canvas.height = img.naturalHeight || RENDER_SIZE;
      canvas.getContext("2d").drawImage(img, 0, 0);
      URL.revokeObjectURL(url);
      canvas.toBlob((fresh) => {
        if (generation !== pngGeneration || !fresh) return;
        pngBlob = fresh;
        if (!pngBtn.disabled) copyBtn.disabled = false;
      }, "image/png");
    };
    img.onerror = () => URL.revokeObjectURL(url);
    img.src = url;
  }).catch(() => {});
}

function copyImage() {
  const blob = pngBlob;
  if (!blob || !navigator.clipboard || typeof ClipboardItem !== "function") {
    setStatus("Couldn’t copy.", "error");
    return;
  }
  navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]).then(() => {
    copyBtn.textContent = "Copied";
    setStatus("", "");
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => {
      copyBtn.textContent = "Copy";
    }, 1200);
  }).catch(() => {
    setStatus("Couldn’t copy.", "error");
  });
}

function readProfiles() {
  try {
    const data = JSON.parse(localStorage.getItem(PROFILE_KEY) || "[]");
    return Array.isArray(data) ? data.filter((item) => item && item.id && item.name).slice(0, PROFILE_LIMIT) : [];
  } catch (err) {
    return [];
  }
}

function writeProfiles(list) {
  localStorage.setItem(PROFILE_KEY, JSON.stringify(list));
}

function snapshot() {
  return {
    payload: payload.value,
    ecc: ecc.value,
    dots: selected("dots"),
    plate: plate.value,
    quiet: quiet.value,
    ink: ink.value,
    paper: paper.value,
    transparent: transparent.checked,
    gradient: gradient.checked,
    gradientType: gradientType.value,
    angle: angle.value,
    ink2: ink2.value,
    corner: corner.value,
    pupil: pupil.value,
    match: matchFinder.checked,
    finder: finder.value,
    logoUrl,
    logoName,
    logoSize: logoSize.value,
    logoPad: logoPad.value,
  };
}

function clearActiveProfile() {
  if (!activeProfileId) return;
  activeProfileId = null;
  renderProfiles();
}

function renderProfiles() {
  profileList.replaceChildren();
  readProfiles().forEach((profile) => {
    const wrap = document.createElement("div");
    wrap.className = "profile";
    const apply = document.createElement("button");
    apply.type = "button";
    apply.className = "profile-name" + (profile.id === activeProfileId ? " is-on" : "");
    apply.textContent = profile.name;
    apply.addEventListener("click", () => applyProfile(profile.id));
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "profile-x";
    remove.setAttribute("aria-label", "Delete " + profile.name);
    remove.textContent = "×";
    remove.addEventListener("click", () => deleteProfile(profile.id));
    wrap.append(apply, remove);
    profileList.append(wrap);
  });
}

function saveProfile() {
  const name = profileName.value.trim().replace(/\s+/g, " ");
  if (!name) {
    profileName.focus();
    return;
  }
  const profiles = readProfiles();
  const existing = profiles.find((item) => item.name.toLowerCase() === name.toLowerCase());
  if (!existing && profiles.length >= PROFILE_LIMIT) {
    setStatus("10 profiles is the limit.", "warn");
    return;
  }
  const entry = Object.assign({ id: existing ? existing.id : String(Date.now()), name }, snapshot());
  const next = existing ? profiles.map((item) => (item.id === existing.id ? entry : item)) : profiles.concat(entry);
  try {
    writeProfiles(next);
  } catch (err) {
    setStatus("Couldn’t save that profile.", "error");
    return;
  }
  clearPreset();
  activeProfileId = entry.id;
  profileName.value = "";
  if (status.dataset.tone === "warn") setStatus("", "");
  renderProfiles();
}

function deleteProfile(id) {
  writeProfiles(readProfiles().filter((item) => item.id !== id));
  if (activeProfileId === id) activeProfileId = null;
  renderProfiles();
}

function applyProfile(id) {
  const profile = readProfiles().find((item) => item.id === id);
  if (!profile) return;
  payload.value = profile.payload || "";
  ecc.value = profile.ecc || "Q";
  setRadio("dots", profile.dots || "rounded");
  plate.value = String(profile.plate ?? 10);
  quiet.value = String(profile.quiet ?? 64);
  setColor(ink, inkHex, profile.ink || "#000000");
  setColor(paper, paperHex, profile.paper || "#ffffff");
  transparent.checked = Boolean(profile.transparent);
  gradient.checked = Boolean(profile.gradient);
  gradientType.value = profile.gradientType || "linear";
  angle.value = String(profile.angle ?? 40);
  setColor(ink2, ink2Hex, profile.ink2 || "#9c3d22");
  corner.value = profile.corner || "";
  pupil.value = profile.pupil || "";
  matchFinder.checked = profile.match !== false;
  setColor(finder, finderHex, profile.finder || "#000000");
  logoUrl = profile.logoUrl || null;
  logoName = profile.logoName || "";
  logoSize.value = String(profile.logoSize ?? 40);
  logoPad.value = String(profile.logoPad ?? 4);
  logoInput.value = "";
  clearPreset();
  activeProfileId = id;
  cancelAnimationFrame(frame);
  render();
  renderProfiles();
}

if (typeof QRCodeStyling !== "function") {
  empty.textContent = "The QR library didn’t load.";
} else {
  bindHex(ink, inkHex);
  bindHex(paper, paperHex);
  bindHex(ink2, ink2Hex);
  bindHex(finder, finderHex);

  form.addEventListener("submit", (event) => event.preventDefault());
  form.addEventListener("input", (event) => {
    const id = event.target.id;
    if (id === "profile-name") return;
    const look =
      event.target.name === "dots" ||
      [
        "plate",
        "ink",
        "ink-hex",
        "paper",
        "paper-hex",
        "transparent",
        "gradient",
        "ink2",
        "ink2-hex",
        "gradient-type",
        "angle",
        "corner",
        "pupil",
        "match-finder",
        "finder",
        "finder-hex",
      ].includes(id);
    if (look) clearPreset();
    clearActiveProfile();
    schedule();
  });

  document.querySelectorAll(".preset").forEach((btn) => {
    btn.addEventListener("click", () => applyPreset(btn.dataset.preset));
  });

  logoInput.addEventListener("change", () => {
    const file = logoInput.files && logoInput.files[0];
    if (file) readLogo(file);
  });

  clearLogoBtn.addEventListener("click", () => {
    logoUrl = null;
    logoName = "";
    logoInput.value = "";
    clearActiveProfile();
    render();
  });

  profileSave.addEventListener("click", saveProfile);
  profileName.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      saveProfile();
    }
  });

  pngBtn.addEventListener("click", () => save("png"));
  svgBtn.addEventListener("click", () => save("svg"));
  copyBtn.onclick = copyImage;

  renderProfiles();
  applyPreset("classic");
}

const themeBtn = document.getElementById("theme");
const THEME_KEY = "nobs-qr-theme";

function applyTheme(theme) {
  const dark = theme === "dark";
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  if (themeBtn) themeBtn.setAttribute("aria-pressed", dark ? "true" : "false");
}

try {
  applyTheme(localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light");
} catch (err) {
  applyTheme("light");
}

if (themeBtn) {
  themeBtn.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch (err) {
      /* preference stays for this view */
    }
    applyTheme(next);
  });
}
