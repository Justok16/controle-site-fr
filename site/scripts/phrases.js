// Page mention-rgpd-formulaire-contact.html : une phrase par formulaire. Le nom de l'entreprise se place dans chaque phrase, et dans ce que les boutons copient.
const VIDE = '[nom de votre entreprise]';
const enHtml = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const places = [...document.querySelectorAll('[data-phrase] .manque')].filter((s) => s.textContent === VIDE);
const boutons = [...document.querySelectorAll('[data-phrase] [data-copier]')].map((b) => ({ b, modele: b.dataset.copier }));

const choix = document.getElementById('formulaire');
const montrer = () => { for (const d of document.querySelectorAll('#phrases > [data-phrase]')) d.hidden = d.dataset.phrase !== choix.value; };
choix.addEventListener('change', montrer);
montrer(); // en revenant sur la page, le navigateur garde le choix
document.getElementById('nom').addEventListener('input', (ev) => {
  const nom = ev.target.value.trim().replace(/\s+/g, ' ');
  for (const s of places) { s.textContent = nom || VIDE; s.classList.toggle('manque', !nom); }
  for (const { b, modele } of boutons) b.dataset.copier = modele.replaceAll(VIDE, () => (nom ? (modele.includes('</') ? enHtml(nom) : nom) : VIDE));
});
