// L'épreuve corrigée au crayon rouge : une petite page d'artisan, annotée comme par un relecteur.
// Décor : cachée aux lecteurs d'écran (le texte à côté dit la même chose) et ignorée par le contrôle.
const crayon = (trace, style, quand, vue = '0 0 100 20') => `<svg class="crayon" viewBox="${vue}" preserveAspectRatio="none" style="--quand:${quand}s" data-style="${style}"><path d="${trace}"/></svg>`;

export const EPREUVE = `<div class="epreuve" aria-hidden="true" data-controle="ignorer">
      <div><span class="enseigne">Menuiserie Durand</span><span class="gros">Fenêtres, portes et escaliers sur mesure</span></div>
      <div class="note"></div>
      <div class="photo"><span class="faute"><svg viewBox="0 0 320 120" width="320" height="120"><path fill="#dbe6fb" d="M0 0h320v120H0z"/><path fill="#b9ccf2" d="M0 98h320v22H0z"/><path fill="#1b45a0" d="M196 8h84v66h-84z"/><path fill="#eaf1ff" d="M202 14h33v54h-33zM241 14h33v54h-33z"/><path fill="#7f9ee0" d="M202 40h33v3h-33zM241 40h33v3h-33z"/><path fill="#8a5a2b" d="M20 98V84h26V70h26V56h26V42h26V28h40v70z"/><path fill="#a8733f" d="M20 81h28v5H20zM46 67h28v5H46zM72 53h28v5H72zM98 39h28v5H98zM124 25h42v5h-42z"/><path fill="none" stroke="#0f1b33" stroke-width="3" d="M26 62 130 8h32M34 84V58M60 70V45M86 56V31M112 42V18M138 28V8"/></svg>${crayon('M4 5C30 2 72 3 95 6c5 5 3 10-2 13C66 22 30 21 5 18 0 13 1 8 4 5', 'photo', 0.5)}</span></div>
      <div class="note"><span class="ecrit q1">Image sans description</span></div>
      <div><span class="faute">Devis gratuit<b>!</b>${crayon('M78 24C82 18 86 15 87 8 88 15 92 19 96 24', 'espace', 1.3)}</span></div>
      <div class="note"><span class="ecrit q2">Espace oubliée</span></div>
      <div><span class="faute">Tél. 05 45 00 00 00${crayon('M20 18C40 21 70 16 99 19', 'souligne', 2.1)}</span></div>
      <div class="note"><span class="ecrit q3">À rendre cliquable</span></div>
      <div><span class="faute">Lorem ipsum dolor sit amet${crayon('M0 11C20 8 45 13 70 9S96 10 100 9', 'barre', 2.9)}</span></div>
      <div class="note"><span class="ecrit q4">Texte de brouillon !</span></div>
      <div class="bas">© Menuiserie Durand</div>
      <div class="note"><span class="ecrit q5">Et les mentions légales ?</span></div>
    </div>`;
