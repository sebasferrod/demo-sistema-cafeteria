# Maqueta base compartida

Feature: base compartida de la maqueta (scaffold Vite + React, portada con menú superior, estilos, catálogo JSON, capa de estado en localStorage, documentación y guía didáctica).
Estado: completado (T1–T7). Git: sin inicializar (decisión del usuario).

## Specs

- S1. Maqueta estática para GitHub Pages, sin base de datos real y con almacenamiento local: "Como no pueden ser sitios dinamicos, no abra base de datos real, usara el almacenamiento local del equipo del visitante." (anteproyecto.md)
- S2. Menú superior con enlaces a las maquetas de los dos clientes: "Habra un menu superior que mostrara botones/enlaces a las maquetas de los distintos clientes (administrador y consumidor final)." (anteproyecto.md)
- S3. Catálogo de productos hardcodeado en un JSON: "Tambien ya habran hardcodeados en un archivo json los distintos productos que se ofertaran." (anteproyecto.md)
- S4. Documentación viva de lo que va surgiendo, separando features del proyecto real y cosas específicas de la maqueta: "Tambien quiero que vayas haciendo una documentacion de las distintas cosas que van surgiendo. Desde features que se implementaran en el proyecto real, hasta cosas que son especificas en la maqueta."
- S5. Guía de lectura didáctica del código: "Haz tambien una guia de lectura didactica del codigo que se implemente."
- S6. Código comentado en español: "el codigo debe ser comentado para su facilidad de entendimiento y mantenimiento."
- S7. Stack: Vite + React + JavaScript (respuesta del usuario en la consulta inicial).
- S8. Primer entregable: "Solo la base compartida" — portada con enlaces a las dos maquetas, `styles/`, `src/store.js`, `data/productos.json`, `docs/` y guía; sin flujos de consumidor ni administrador todavía.
- S9. Git: "No por ahora" (respuesta del usuario).

## Tasks

- [x] T1 — Scaffold Vite + React JS (S7, S9): `package.json`, `vite.config.js`, `vitest.config.js`, `index.html`, `.gitignore`, `public/favicon.svg`.
- [x] T2 — Estilos base y layout con menú superior (S2): `styles/global.css`, `src/components/Layout.jsx`, `src/components/TopMenu.jsx`.
- [x] T3 — Catálogo hardcodeado y datos del salón (S3): `data/productos.json` (16 productos, 4 categorías), `data/salon.json` (8 mesas, 2 mozos).
- [x] T4 — Capa de estado en localStorage (S1): `src/store.js` + `src/store.test.js` (7 tests, RED→GREEN).
- [x] T5 — Portada y rutas placeholder de consumidor y administrador (S2, S8): `src/main.jsx`, `src/App.jsx`, `src/pages/Home.jsx`, `src/pages/PlaceholderPage.jsx`, `src/pages/ConsumerMockup.jsx`, `src/pages/AdminMockup.jsx`, `src/pages/NotFound.jsx`.
- [x] T6 — README, docs de features del proyecto real y de la maqueta, y guía didáctica (S4, S5, S6): `README.md`, `docs/features-proyecto-real.md`, `docs/decisiones-maqueta.md`, `docs/guia-lectura-codigo.md`.
- [x] T7 — Verificación (tests y build): `npx vitest run` → 7/7 verdes; `npx vite build` → build OK en `dist/`; `vite preview` sirvió index, JS, CSS y favicon con 200.

Commits: no aplica (git desactivado por decisión del usuario, S9).

## Log

- L1 (usuario): "Quiero que leas anteproyecto.md y empieces con la implemantacion del proyecto. Explora, consultame y vamos realizando la web de la maqueta. Tambien quiero que vayas haciendo una documentacion de las distintas cosas que van surgiendo. Desde features que se implementaran en el proyecto real, hasta cosas que son especificas en la maqueta. Haz tambien una guia de lectura didactica del codigo que se implemente. el codigo debe ser comentado para su facilidad de entendimiento y mantenimiento."
- L2 (usuario, consulta inicial): Stack = Vite + React + JavaScript. Primer entregable = solo la base compartida. Idioma: todo en español (docs, guía y comentarios; identificadores de código en inglés). Git: no por ahora.
- L3 (usuario, duda de stack): preguntó si Vite + JS vanilla permite React, si se puede publicar React en GitHub Pages, qué pasos extra hay y si sería un subrepositorio. Respondido en el turno; sin cambios de alcance.
- Evidencia: `npx vitest run` → Test Files 1 passed, Tests 7 passed. `npx vite build` → 33 modules transformed, dist/index.html + assets CSS/JS. `vite preview` en :4173 → index, assets JS/CSS y favicon respondieron 200.
