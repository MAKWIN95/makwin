# MAKWIN - Sistemas y Arquitectura

## 🎨 Estética y Diseño (guía única, desde v1.1.48)

**La idea: una sala de museo.** La web es la pared y las obras son lo único que habla. Todo lo que no sea una obra va callado: sin colores propios, sin emojis, sin adornos.

### Reglas
1. **Una cosa por pantalla.** Si hay dos botones, solo uno manda (`glass-button--primary`).
2. **Blanco, negro y sus grises.** El color lo ponen las obras. Excepciones: rojo para borrar y para la cifra de avisos, rosa del «me gusta». Nunca azul ni degradados de color. El amarillo es solo de los vídeos.
3. **Una letra: Inter.** Los poemas tienen las suyas (`client/lib/poem-fonts.ts`). El logo es «makwin» en 800.
4. **Todo se mueve como un objeto de verdad.** Nada aparece ni se cambia de golpe; con `prefers-reduced-motion`, quieto.
5. **Los textos suenan a persona.** Dicen qué pasa y qué hacer, en frases cortas y español de España («añade», no «agrega»). Nunca «Error», «Sin resultados» ni palabras de catálogo («plataforma», «colección curada», «experiencias»).
6. **Los momentos que se olvidan también se diseñan:** la página vacía, el fallo y el logro.

### Valores (en `client/global.css`; usa siempre las variables)
| Qué | Valor |
|---|---|
| Fondo / texto | `--background`, `--foreground` (tema claro y oscuro) |
| Texto secundario | `--muted-foreground` |
| Líneas | `hsl(var(--foreground) / 0.1)` más o menos |
| Sala oscura (inauguración, imagen para compartir) | `#0E0E0F` con `#F2F2F0`, en los dos temas |
| Letra | 12, 14, 16, 20, 24 y 30 px. No añadas tamaños por debajo de 12 px |
| Esquinas | botones redondos del todo; ventanas 22 px; menús 14 px; tarjetas de obra 16 px; marcos y cuadros, rectas |
| Movimiento | `cubic-bezier(0.32, 0.72, 0, 1)`, entre 0,2 y 0,6 s |

### Piezas que ya existen (no hagas otras)
- Botones: `glass-button`. Ventanas: `GlassSheet`. Lo que se abre y se cierra: `Reveal`.
- Página sin nada: `EmptyWall` (marcos vacíos) donde irían obras; `.page-empty` en el resto.

### La inauguración: el momento propio de MAKWIN
`client/components/Inauguracion.tsx`. Al publicar, la obra baja colgada de dos cables, se balancea y se queda quieta; se enciende la luz y salen la cartela y el sello «Primeras obras».
- `UploadWork` lleva a la obra con `state: { estreno: true }`; `WorkDetail` la enseña una sola vez y solo cuando la obra está `published`. Si está en revisión, no hay inauguración.
- La imagen (1080 × 1920) se dibuja en el navegador: `client/lib/share-image.ts`. En el móvil se comparte; en el ordenador se guarda.
- Se vuelve a abrir desde «Compartir» en tus propias obras.
- Al cerrarla, la obra viaja a su sitio en la página.

## 🔗 Enlaces compartidos (desde v1.1.48)

`server/compartir/tarjeta.ts`, llamado desde `middleware.ts`. WhatsApp, Instagram, X, Telegram… mandan un robot a leer cada enlace. Solo esos robots reciben una página mínima con la foto, el título y el artista de `/work/:id`, `/u/:usuario` y `/p/:usuario`. Las personas y los buscadores reciben la web normal.
- Lee con la clave pública: una obra en revisión, un artista expulsado o un portfolio privado dejan la tarjeta general. Un portfolio por enlace necesita su clave y lleva `noindex`.
- Usa la copia ligera de la foto si existe. Poemas, canciones y vídeos sin portada llevan la imagen de MAKWIN.
- Si algo falla, sale la página de siempre.
- **Mientras `ESPERA_ACTIVA` sea `true` no actúa:** los enlaces enseñan la cuenta atrás.

---

## 🧭 Navegación (desde v1.1.36; v1.1.37)

- **Móvil y pantallas táctiles** (la misma regla que `phone:`): `client/components/TabBar.tsx` es una barra flotante de cristal abajo con cinco botones: Inicio, Siguiendo, **Subir obra en el centro**, Notificaciones (con la cifra en rojo) y Mi perfil (la foto).
  - Una gota de cristal se desliza hasta la pestaña de la página en la que estás. Solo se mueve con `transform` (sin rebote ni pasarse) y empieza a moverse al tocar, antes de que cargue la página nueva, para que nunca se entrecorte.
  - Al bajar por la página la barra se encoge un poco y al subir vuelve a su tamaño.
  - Tocar la pestaña en la que ya estás sube al principio de la página.
  - Se esconde deslizándose en las páginas que tienen su propia barra abajo o que se envían a otros: el inicio de sesión, `/p/`, `/beats`. En `/subir-obra` se queda.
  - Mientras está visible, `html.has-tabbar` deja espacio debajo.
  - **Guardados** no está en la barra: está en tu propio perfil (botón «Guardados» junto al portfolio) y en el menú de la foto.
- **Ordenador:** las tres líneas, a la izquierda de la flecha de volver, abren `client/components/NavDrawer.tsx`, un panel de cristal que entra desde la izquierda con todo agrupado (Explorar, Lo tuyo, Cuenta). Se cierra con Esc, al pulsar fuera, con la X o al elegir una página. Su estado está en `client/lib/nav-drawer.ts`, fuera de las páginas, para que se cierre con su propia animación aunque cambie la página.

## 🔔 Siguiendo, Guardados y Notificaciones (desde v1.1.38)

- **Páginas como de app (desde v1.1.50):** perfil, Novedades, Siguiendo y Nueva obra. En el móvil no llevan la barra de arriba: empiezan con `client/components/AppHead.tsx` (título grande y un botón a la derecha). `phone-only` esconde en el ordenador lo que ya está en la barra.
- **Perfil:** `CanvasStage.tsx` son las obras como lienzos 3D que se deslizan (lado fino, difuminado y con esquinas suaves: nunca debe parecer una caja). Debajo, una línea con nombre, «Portfolio» y el lápiz; `WorkChips.tsx` filtra. Desde v1.1.54 nunca se pisan: `client/lib/stage-layout.ts` calcula el sitio de cada uno sobre lo que ve el ojo (perspectiva y grosor incluidos) y deja siempre el mismo hueco. En ordenador el perfil usa todo el ancho y compartir va en la línea del nombre.
- **Rendimiento del perfil (v1.1.54):** nada de `filter: blur()` en vivo. La luz del fondo (`ProfileGlow.tsx`) y los cantos de los lienzos salen de una miniatura (`soft-picture.ts`) que el navegador solo estira. Deslizar no vuelve a dibujar la página (la luz se avisa por `ref`). `.canvas-block` no puede llevar `will-change: opacity`: Chrome aplana el 3D. Las estrellas parpadean a pasos comunes de 0,1 s (`twinkle()`); una animación continua obliga a redibujar toda la página 60 veces por segundo.
- **Un solo menú en ordenador (v1.1.54):** tu foto abre el mismo panel que las tres líneas (`NavDrawer.tsx`, ya con «Cerrar sesión», `use-sign-out.ts`). En móvil la foto conserva su menú corto.
- **Siguiendo:** por artista (`ArtistWall.tsx`). `client/lib/fit-wall.ts` decide el reparto según la forma de cada obra: prueba todas las combinaciones y elige la que menos corta; si una no cabe, va entera sobre su propio difuminado. `picture-ratio.ts` mide las imágenes antes de colgarlas. Con más de 3 obras (v1.1.53) la pared no crece hacia abajo: `fitStrip` la cuelga a una sola altura y sigue hacia la derecha, con la siguiente obra asomando por el borde, de 8 en 8 según se desliza, y acaba en «Ver su perfil»; con ratón salen dos botones. Al volver de una obra, la pared está donde estaba.
- **Nueva obra:** fotos de objetos 3D en `client/assets/nueva-obra/`, cada una en versión oscura y clara.
- **Novedades** (`client/pages/Notifications.tsx`): arriba, las obras propias con me gusta de los últimos 7 días; debajo, Hoy, Esta semana y Anteriores, una fila por aviso con la cara de la persona. La ventana de la campana (`NotificationsPanel.tsx`) mide 380px desde la v1.1.74: su borde derecho sigue el de los botones y se abre naciendo del ancho de ellos. Guardados sigue con `PageTitle.tsx`.
  - Van por grupos: «Nuevas» (sin leer), «Esta semana» y, plegadas en una sola fila, «Anteriores» (más de 7 días), que se abre al tocarla, como en TikTok.
  - Si solo hay antiguas, salen abiertas.
  - No se pueden borrar: el dueño lo descartó.

## 🖼️ La página de una obra (orden desde v1.1.75)

- **Todo a mano sin deslizar:** me gusta, comentar, guardar y compartir van en `.work-actions`, justo debajo de la obra y nunca encima de ella. `--art-room` (`client/global.css`) da a la obra el alto justo para que quepan la obra, la fila y la barra de abajo. Si la obra es más larga que la pantalla (un poema), la fila espera pegada abajo hasta que llega su final.
- **Compartir lo guarda todo (v1.1.76), como TikTok:** `ShareSheet.tsx` abre una ventana con copiar enlace, WhatsApp, Telegram y «Más» (la ventana del móvil, si existe); debajo y aparte, denunciar. En tus obras, además la imagen para compartir, editar y eliminar. Una obra sin publicar solo enseña sus opciones.
- **Orden en una columna:** obra, acciones, título, descripción, hashtags pequeños, último comentario, perfil y más obras. **En dos columnas (desde 1024 px):** título, acciones, descripción, hashtags, perfil, comentarios y más obras.

## 💬 Comentarios en las obras (desde v1.1.74)

- **Dónde:** `client/components/comments/` (`Comments`, `CommentList`, `Composer`, `CommentsSheet`), `client/comments.css`, `client/lib/use-comments.ts`, `shared/comments.ts`. En móvil (la regla `phone:`) el botón de comentar bajo la obra abre una hoja y la obra sube con ella, pequeña y entera; si ya hay comentarios, el último se ve antes del perfil. En ordenador están siempre a la vista en la columna de la derecha, y las pinturas y fotos se quedan quietas al bajar.
- **Leer:** directamente de la base de datos (RLS), 8 primeros y luego de 20 en 20; las respuestas solo al abrirlas. Una obra sin comentarios no hace ninguna pregunta.
- **Escribir:** solo el servidor, `server/comments/handler.ts`, en `/api/reports?area=comentarios` (en `api/` ya hay 12 archivos, el máximo). 300 letras, sin enlaces, filtro propio (`findBlockedInComment`, más estricto que el de las obras), 5 por minuto y 60 por hora, no repetir lo mismo.
- **Respuestas:** un solo nivel; responder a una respuesta queda en la misma conversación y dice a quién (`reply_to`).
- **Quién puede quitar:** quien lo escribió, el artista de la obra y un administrador. Hay 5 segundos para deshacer. El artista puede cerrar los comentarios de su obra; los que había se quedan.
- **Avisos:** `work_commented` y `comment_reply`, con lo que se ha dicho; llevan a `/work/ID?comentario=ID`. Se van con el comentario.
- **Denuncias:** a la tercera persona distinta se esconde solo hasta que alguien lo mire. En Administración, pestaña «Comentarios»: los denunciados y las obras nuevas que nadie ha comentado, para contestar desde ahí.
- **Borrar una obra o una cuenta** se lleva sus comentarios, denuncias y avisos (en cadena).

## 📁 Carpetas en Guardados (desde v1.1.39)

Como las colecciones de TikTok. Cada persona hace las carpetas que quiera, con el nombre que quiera, y mete en ellas sus obras guardadas.

- **Base de datos** (`supabase/migrations/20261128180000_save_folders.sql`, aplicada el 28 nov 2026):
  - `save_folders` (nombre de 1 a 40 letras, máximo 100 por persona) y `save_folder_works` (qué obra hay en qué carpeta).
  - Privadas: cada persona solo ve y cambia las suyas. Solo se puede meter en una carpeta una obra que tengas guardada.
  - Quitar una obra de Guardados la quita de todas tus carpetas. Borrar una cuenta, una obra o una carpeta se lleva sus filas.
  - Borrar una carpeta nunca borra sus obras: siguen en Guardados.
- **App:**
  - `client/lib/save-folders.ts`: una sola copia de las carpetas para toda la app; los cambios se ven al momento y se deshacen si el servidor dice que no. Sin las tablas, la opción no aparece.
  - `client/pages/Saved.tsx`: fila de carpetas arriba («Todo», tus carpetas con 4 portadas, «Nueva carpeta»). Al elegir una se ve solo lo suyo (`?carpeta=`), con «Añadir obras» y el menú ⋯ (cambiar nombre, borrar).
  - `client/components/SaveToast.tsx`: al guardar una obra en cualquier sitio sale «Guardado · Añadir a carpeta» unos segundos.
  - `client/components/SaveFolderSheets.tsx`: las ventanas (elegir carpetas, nombre, borrar, elegir obras), sobre `client/components/GlassSheet.tsx`, que sube desde abajo en el móvil y aparece en el centro en el ordenador.

## 📤 Subir obra (desde v1.1.37)

`client/pages/UploadWork.tsx`, como «nueva publicación» en una red social:

- **Inicio:** «Nueva obra». Una tarjeta grande de Galería (hasta 10 fotos; también acepta un vídeo o un audio) y debajo Cámara (solo móvil), Poema y Vídeo. En el ordenador también se pueden arrastrar archivos.
- **Vídeo** (desde v1.1.46, sustituye a la tarjeta de Audio, que el dueño veía sin sentido): abre solo vídeos. Bajo el vídeo sale la regla, como la del carrusel: tiene que ser una obra (corto, videoclip, videoarte, montaje con mirada de cine), nada de vlogs ni día a día. La misma regla está en la ventana «¿Qué puedo subir?» (`client/lib/what-to-upload.ts`) y en las Condiciones, punto 5 (`LEGAL_UPDATED` 2026-12-04). Las canciones y beats se siguen subiendo desde Galería o arrastrando el archivo.
- **Móvil, en dos pasos:** primero la obra (encuadre, formato, orden) con «Siguiente»; luego «Detalles» (miniatura, título, descripción, tipo) con «Publicar». Si falta algo, «Publicar» vuelve al paso donde falta.
- **Ordenador:** la obra a la izquierda y los detalles a la derecha, en una sola pantalla.
- **Hashtags:** se escriben dentro de la descripción («… #retrato #oleo»). Al publicar, `splitHashtags` (`client/lib/utils.ts`) los saca del texto y los guarda aparte, y la obra los enseña separados. Mientras escribes se ven como etiquetas debajo. Los poemas mantienen su campo propio de hashtags, para no tocar los versos.

## ⏳ Sala de espera (acceso anticipado, desde v1.1.33)

Mientras `ESPERA_ACTIVA` sea `true` en `shared/lanzamiento.ts` (desde v1.1.45; `middleware.ts` la reexporta), makwin.art está cerrada. Cualquier dirección (páginas, `/beats`, portfolios, obras) enseña la cuenta atrás y la caja de contraseña de acceso anticipado.

- **Dónde está:**
  - `middleware.ts` (Vercel Routing Middleware, corre antes de servir o cachear nada);
  - la página en `server/espera/pagina.ts`;
  - su aspecto y comportamiento en `public/espera/` (sin scripts en línea, por la CSP).
- **Por qué no se puede saltar:**
  - Sin pase no se sirve nada de la web: ni HTML, ni `/assets`, ni `/api` (401), ni archivos.
  - El pase es una cookie `makwin_acceso`: HttpOnly, Secure, SameSite=Lax, válida 24 horas (120 días hasta v1.1.44) y firmada con HMAC-SHA256 con `GATE_SECRET`.
  - La contraseña solo se compara en el servidor, con un máximo de 8 intentos cada 10 min por dirección (Redis).
  - Sin `GATE_SECRET` o sin `EARLY_ACCESS_PASSWORD` no entra nadie.
- **Contraseña:** `EARLY_ACCESS_PASSWORD` en Vercel. Admite varias separadas por comas y no distingue mayúsculas, tildes, espacios ni guiones. Cambiarla exige volver a publicar; los pases ya dados siguen valiendo.
- **Qué sigue abierto:**
  - solo los archivos exactos de `OPEN_FILES` (iconos, imagen para compartir, `theme-boot.js` y `/espera/*`);
  - la copia nocturna (`/api/reports` con `CRON_SECRET`).
- **Contador y apertura:** `LANZAMIENTO` en `shared/lanzamiento.ts`. Con `SE_ABRE_SOLA = true` la web se abre sola en ese segundo: `middleware.ts` pregunta a `estaCerrada()` en cada petición, sin publicar nada. `ESPERA_ACTIVA = false` la abre antes; mover `LANZAMIENTO` la retrasa. La página de espera, al llegar a cero, prueba `/version.json` cada pocos segundos (repartido al azar) y entra sola; a quien esté a medias de crear la cuenta le sale un botón en vez de moverlo.
- **Correos de cuenta:** `POST /api/auth-email` pasa sin pase (desde v1.1.40). Es el gancho de Supabase que manda los correos de confirmar cuenta y de nueva contraseña; comprueba la firma de Supabase él mismo. Antes la espera lo bloqueaba y esos correos no salían.
- **Pista de la contraseña apagada** (desde v1.1.43): `PISTA_EN_VIDEOS = false` en `server/espera/pagina.ts`. La página no menciona la contraseña escondida en los vídeos ni enseña la casilla, porque aún no ha salido ningún vídeo con ella. El equipo entra con `/?acceso`, que enseña solo la casilla («Escribe la contraseña para entrar.»). Cuando salga el vídeo, se pone `true` (lo dice el dueño) y vuelve el texto de los vídeos. El enlace a TikTok va siempre debajo del recuadro de cuenta.
- **Enlace de invitación** (desde v1.1.44): `www.makwin.art/?clave=<contraseña>` hace lo mismo que escribirla: mismo límite de intentos, misma cuenta de entradas y el mismo pase (24 horas desde v1.1.45). Después redirige (303) a la misma dirección sin la contraseña. Si la contraseña es mala, sale la sala de espera normal. Es para que el dueño invite a alguien a mano; quien tenga el enlace tiene la contraseña.
- **Pase de un día y acceso en la cuenta** (desde v1.1.45, pedido por el dueño):
  - El pase del navegador dura 24 h (`PASS_HOURS`): una vez al día el contador vuelve a recibirte.
  - `passState` da `ok`, `grace` o `none`. Las páginas nuevas piden `ok`. El código y la API aceptan también `grace` (pase acabado hace menos de 12 h, o uno largo de 120 días de antes), para que una página ya abierta no se corte a medias. Los pases largos de antes ya no abren páginas.
  - **La cuenta guarda el acceso:** marca `app_metadata.acceso_espera = true` (solo la escribe el servidor). `POST /__acceso/cuenta` con la sesión (`Authorization: Bearer`): si el navegador tiene pase (`ok` o `grace`), marca la cuenta; responde `{ acceso }`; con `{ entrar: true }` y acceso, da un pase nuevo de un día. Crear cuenta no basta: hay que haber entrado una vez con pase. Límite propio de 40 llamadas cada 10 min por dirección.
  - La espera (`espera.js`) pregunta al iniciar sesión (y al cargar con sesión guardada). Con acceso enseña «Entrar a MAKWIN» bajo el contador y pliega la casilla de contraseña. Al poner la contraseña con sesión iniciada, marca la cuenta antes de entrar.
  - Dentro de la web, `client/lib/acceso-cuenta.ts` marca la cuenta una vez por visita si hay sesión (así quedan marcados quienes entraron con el enlace o con pases de antes).
  - **Contador pequeño** (`client/components/CuentaAtras.tsx`): pastilla «Abrimos en 8 d 03 h 12 min» arriba de la galería, solo mientras `ESPERA_ACTIVA` y antes de `LANZAMIENTO`. Al tocarla, la página se desvanece y abre `/?contador`: con pase `ok`, el middleware enseña el contador igualmente, sin casilla y con «Entrar a MAKWIN» (`data-pase`), que vuelve a la dirección de antes.
- **Cuenta desde la espera** (desde v1.1.40; texto y Google desde v1.1.43): recuadro «Crea tu cuenta con antelación» con «Continuar con Google» arriba, «o con tu correo» y debajo «Crear cuenta / Iniciar sesión». La línea legal va debajo de todo y vale para las dos formas.
  - **Google** hace lo mismo que la web (`client/lib/google-id.ts`): en los orígenes que Google admite, su botón casi invisible va encima del nuestro y su ventana nombra makwin.art. El token va a `/auth/v1/token?grant_type=id_token` con el nonce. En cualquier otro sitio, o si falla, se va a `/auth/v1/authorize?provider=google` con vuelta a `/galeria?makwin_oauth=google` (la misma de la web, ya permitida), y la espera recoge la sesión del `#access_token`. Las cuentas nuevas de Google tienen el usuario provisional `user_…`; lo eligen en la web al entrar.
  - Lo hace `public/espera/espera.js` contra Supabase directamente, con Turnstile (la misma clave que la web).
  - La sesión se guarda en `localStorage['sb-token']`, en el mismo formato que supabase-js. Al poner la contraseña de acceso, la web abre ya con la sesión iniciada.
  - El registro pasa nombre, usuario, idioma y avatar por defecto en los metadatos. `handle_new_user` crea el perfil completo.
  - El enlace del correo de confirmación vuelve a `/login#access_token=…`. La página de espera guarda esa sesión y limpia la dirección. Los enlaces de nueva contraseña (`type=recovery`) se dejan para la web.
  - La dirección y la clave pública de Supabase llegan a la página como atributos `data-sb-url` y `data-sb-key`, sacados de `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` en el middleware. Si faltan o tienen forma rara, el recuadro no sale.
  - No hay «olvidé mi contraseña» en la espera: se usa dentro de la web.
- **Textos legales sin pase:** `/condiciones`, `/privacidad`, `/cookies` y `/aviso-legal` se sirven como HTML estático (`server/espera/legal.ts`), con los mismos textos de `client/lib/legal-texts.ts`. Son necesarios porque crear cuenta exige aceptarlos. Con pase se ve la página normal de la web.
- **Tarjetas QR** (`?t=c1`, `?t=c2`): la página de espera cuenta la visita en Umami y la guarda para el registro de esa visita. Los QR impresos abren `https://makwin.art/?t=c1` y `?t=c2`, que redirigen a `www` sin perder `?t`. Lo protegen `espera.test.ts` y `analytics.test.ts`: no cambiarlos nunca.
- **Límite conocido:** la base de datos (Supabase) se consulta desde el navegador con la clave pública. Quien ya la tuviera de antes podría leer datos públicos directamente. Cerrarlo del todo exige cambiar esa clave (decisión del dueño).

## 🧯 Fusible de la revisión automática

- `server/lib/check-budget.ts`: mirar fotos es lo que más servidor gasta (unos 2 s por foto) y el plan gratis de Vercel, si te pasas, apaga la web entera hasta 30 días. Tope de 4.000 fotos al mes (`CHECKS_PER_MONTH` en Vercel lo cambia) y 150 al día por persona; un vídeo cuenta como 6. Pasado el tope, la obra espera en el panel («no se ha podido analizar») y la web sigue. Si Redis falla, se revisa como siempre.

## 🔎 Google y las guías

- **Guías** (`/guias`, `server/guias/`): diecinueve páginas con lo que buscan los artistas (portfolio, precio de un cuadro, cuadrícula, paleta, sílabas…). HTML puro servido por `middleware.ts`, abierto también con la web cerrada. Textos en `server/guias/textos/` (Markdown pequeño y estricto, `texto.ts`), herramientas en `herramientas.ts` y `public/guias/guias.js` (calculadora, cartela, certificado, cuadrícula y paleta; las sílabas en `silabas.js`: nada sale del navegador, y los datos de la obra pasan de una a otra por `localStorage`). La herramienta va lo primero; debajo, una sola línea discreta hacia MAKWIN (`guino`). Al cambiar de verdad un texto, cambiar su `actualizada`. No hacer guías en serie: Google lo castiga.
- **Historias de una obra** (`/historias`, `server/historias/`): un artista real contesta tres preguntas (`PREGUNTAS`) sobre una obra (cuadro, foto, canción o poema). Un archivo por historia en `textos/`, añadido en `indice.ts`. Solo con su sí por escrito al texto y a las fotos (`permiso`), nunca nada inventado. Con la lista vacía, la dirección no existe.
- **Convocatorias** (`/convocatorias`, `server/convocatorias/lista.ts`): concursos abiertos leídos en sus bases (nunca copiados de un listado), con lo que cede quien se presenta. Las pasadas desaparecen solas a medianoche de Madrid; sin ninguna abierta, la página lleva `noindex`. Hay que añadir nuevas cada semana. Desde la v1.1.66 cada una dice si admite a quien vive fuera de España (`fuera: true`); «Vives en» (`public/guias/convocatorias.js`) enseña solo esas y empieza en «Otro país» si el reloj del móvil no es de España.
- **La portada cerrada se explica sola** (v1.1.83, 26 dic, pedido del dueño): bajo la cuenta atrás dice qué es MAKWIN, y antes de crear cuenta hay dos piezas, «Herramientas y guías» y «Convocatorias abiertas» (`YA` en `server/espera/pagina.ts`). El índice se titula «Guías y herramientas para artistas».
- **Cada convocatoria dice siempre qué cuesta y qué cedes, y casi todas cómo se manda** (v1.1.82, 26 dic, pedido del dueño): `coste` es obligatorio y nunca se manda a la gente a «mirar las bases»; un test lo impide. «Sin coste» si las bases lo dicen; «Las bases no piden ningún pago» si explican todo el proceso y no lo piden. Si quien organiza calla algo, se pone a qué correo preguntarlo.
- **Herramientas nuevas** (v1.1.58, 25 dic): cuánto cobrar por un dibujo, un vídeo o un mural, medidas de lienzos y tamaño de impresión. El HTML en `server/guias/herramientas-nuevas.ts`; cada una carga solo lo suyo (`NECESITA`): `comun.js` (números, dinero, moneda), `cobrar.js`, `lienzos.js`, `imprimir.js` y `nuevas.css`. La moneda sale de la hora del móvil (`deAqui`), se puede cambiar y se recuerda; las cifras puestas son ejemplos que cambian con ella (`data-dinero` = horas de trabajo que valen), y lo que escribe la persona no se toca. Las cuentas se prueban con los mismos archivos que carga la página. Las proporciones (horas por minuto de vídeo, por metro de mural, por tamaño de papel) están explicadas en cada guía: si se cambian en el código, cambiar también la tabla del texto. Por qué estas y no otras: `docs/crecimiento/estudio-paises-25dic.md`.
- **En portugués** (`/pt/ferramentas`, v1.1.60, 25 dic): prueba de cuatro páginas escritas de cero para Brasil: contador de sílabas poéticas (`pt-silabas.js`: allí se cuenta hasta la última sílaba fuerte), precio de un cuadro, cuadrícula con letras y números, y medidas de telas. Textos en `server/pt/paginas.ts`, herramientas en `server/pt/herramientas.ts`. Usan el mismo marco que las guías (`marco`, sus palabras en `MARCO`). Cada página dice a los buscadores cuál es su pareja en español (`server/guias/idiomas.ts`). La página avisa de que MAKWIN por dentro solo está en español e inglés. No añadir más hasta ver si estas traen gente.
- **Qué idioma recibe cada uno** (v1.1.91, 26 dic, pedido del dueño): las páginas abiertas y la portada con la cuenta atrás están en español, inglés y portugués, con selector arriba (`selector` en `server/guias/idiomas.ts`). Se decide sin preguntar ni guardar nada: lo elegido en el selector (cookie `makwin_idioma`, solo se pone al elegir) → el idioma del navegador → el país de la conexión si el navegador no dice idioma. Quien no habla ninguno de los tres recibe inglés; catalán, gallego y euskera, español. Quien llega de un buscador se queda en la página que eligió (salvo de español a portugués, como antes). A los robots de los buscadores nunca se les mueve: una dirección por idioma, con `hreflang`. La portada es una sola dirección (`/`), a los buscadores siempre en español; `/?idioma=en` la cambia y lo recuerda.
- **En inglés** (`/en/guides`, v1.1.91): 17 guías escritas para allí (`server/en/crear.ts`, `ensenar.ts`, `vender.ts`); solo faltan las dos de poesía en español. Las herramientas son las mismas de las españolas con las palabras cambiadas: el HTML en `server/en/herramientas.ts` y lo que dicen los scripts en `public/guias/en.js` (`T('frase {0}', x)`). La portada, en `server/espera/palabras.ts` y `public/espera/palabras.js`. **Un texto nuevo en una herramienta o en la portada necesita su traducción o falla `server/en/en.test.ts`.** Pulgadas o centímetros según la hora del móvil (`public/guias/unidades.js`; las cuentas siguen en cm). Otra lengua: añadirla a `LENGUAS`, sus páginas y sus dos listas de palabras.
- **Las escenas de barro** (v1.1.70, 25 dic): cada página pública lleva la suya, con la gente de nuestro kit 3D, de día y de noche, de pie sobre las líneas de la página (el borde de la herramienta, una regla, una balda). Qué escena va en cada página y qué se ve en ella: `ESCENAS` (`server/guias/escenas.ts`); una guía nueva necesita la suya y su imagen para compartir (`public/guias/compartir/<slug>.jpg`), o el test falla. Cómo se hacen: `docs/disenos-guias-25dic/LEEME.md`. Son webp quietas, no 3D en el móvil: pesan poco y la herramienta funciona antes de que carguen. La de noche solo se pide al pasar a oscuro. La pared donde cuelga el cuadro a su tamaño real la comparten tres herramientas (`public/guias/pared.js`); en Safari una `image` de SVG no se coloca con `x`/`y` de estilo: se mueve con `transform`. Con herramienta, esta va justo debajo del título (`conHerramienta`) y el texto que la presenta, después.
- **Que se vea que se pulsa** (v1.1.79, 26 dic, pedido del dueño): cada enlace a otra guía es una pieza con fondo y flecha sobre la que está de pie su escena (`tarjeta` en `server/guias/pagina.ts`, `.pieza` y `.ir` en `guias.css`; la usan también las portuguesas), y las convocatorias llevan un botón con palabras. El logo de arriba vuelve al inicio de estas páginas (`/guias` o `/pt/ferramentas`); solo desde ese inicio lleva a MAKWIN. En el móvil, la fila de artistas de la portada se asoma una vez hacia la derecha y vuelve, para que se vea que sigue (v1.1.80, `asoma` en `guias.css`; no con «reducir movimiento»).
- **Camisetas (`/merch`) escondidas** (v1.1.81, 26 dic, decisión del dueño: los productos eran inventados): la dirección lleva a la galería. La página sigue en `client/pages/Merch.tsx`; para recuperarla, volver a ponerla en `client/App.tsx`.
- **Claro y oscuro en estas páginas:** guías, convocatorias e historias abren siempre en beige claro, diga lo que diga el móvil (pedido del dueño, 25 dic). El botón de arriba las pasa a oscuro y se recuerda aparte (`makwin-guias-tema`, `public/guias/tema.js`): no cambia el tema de MAKWIN.
- **Buscadores** (`server/buscadores/buscadores.ts`): con la web abierta, los robots de búsqueda (y solo ellos) reciben la misma página con la obra, el perfil o la portada ya escritos dentro, y un 404 de verdad si no existe. Si la base no contesta, reciben la web normal. Las cuentas `ejemplo_*` no salen.
- **Mapa** (`/sitemap.xml`): lo escribe el middleware. Cerrada, solo portada y guías; abierta, también obras y artistas.
- **IA:** `robots.txt` cierra el paso a los robots que entrenan modelos (no a los de búsqueda) y se reserva el derecho de minería de datos (`/.well-known/tdmrep.json` y la cabecera `tdm-reservation`).

## ⚡ Primeras obras (desde v1.1.41)

- La fecha de apertura vive en un solo sitio: `shared/lanzamiento.ts` (`LANZAMIENTO`, miércoles 20 ene 2027 20:00 Madrid; antes 12 dic y 10 ene, el dueño la movió el 26 dic por sus exámenes, v1.1.85; los textos la sacan de `diaApertura()`). La sala de espera (`middleware.ts`) y la web la leen de ahí; cambiarla allí cambia las dos.
- **Sello para siempre:** toda obra con `created_at` anterior a `LANZAMIENTO` lleva el sello «Primeras obras» (pastilla negra con el logo sobre la tarjeta, `FirstWorkSeal`) y «Primeras obras de MAKWIN» en su página. Se calcula con la fecha, sin columna nueva ni migración. Solo en obras publicadas.
- **Arriba la primera semana:** hasta `PRIMERAS_ARRIBA_HASTA` (domingo 17 ene 2027 20:00) el inicio pide aparte las obras anteriores a la apertura (hasta 120, más nuevas primero, sin autores baneados) y las pone delante del feed normal, quitándolas del resto para no repetirlas. El feed premia lo nuevo, así que sin esto se hundirían al momento. Pasada esa fecha el inicio vuelve a ser solo el feed.
- Los vídeos de antes de la apertura prometen este sello (guion del vídeo 3).
- **Cuántos entran con la contraseña (desde v1.1.42):** la puerta (`middleware.ts`, `countEntry`) suma 1 en Redis a `espera:entradas` y a `espera:entradas:AAAA-MM-DD` (día de Madrid, se guarda 60 días) cada vez que alguien acierta, y lo mismo en `espera:fallos` con cada intento fallido que no esté vacío. Si Redis falla, se entra igual. El panel de Administración lo enseña arriba (`AdminEspera`, datos en `GET /api/reports?scope=panel` → `espera`): total, hoy, fallos, cuentas, obras con el sello y los últimos 7 días. Una persona que entra desde dos aparatos cuenta dos veces. Umami también apunta el evento `acceso-anticipado`, pero los bloqueadores se lo saltan.

## 👤 Perfil rápido (desde v1.1.40)

- `client/lib/profile-cache.ts` guarda en memoria lo último visto de cada perfil (perfil, obras y contadores). Al volver a un perfil sale al instante y se refresca por detrás, sin ruedita.
- El perfil propio se pide en un momento libre al abrir la app (desde `TabBar`), así el botón «Mi perfil» de la barra lo encuentra ya cargado. Con el perfil propio las cuatro consultas van a la vez; con otro, primero el perfil y luego las tres a la vez. Antes iban de una en una, unos 2–3 s.
- Al saber quién mira (un momento después de cargar), el perfil se refresca en silencio, sin volver a la ruedita.

## 🔐 Sistema de Autenticación y Autorización

### Estados de Usuario
1. **No autenticado**: Sin sesión
2. **Logrado**: Sesión activa con perfil cargado
3. **Cargando**: Auth context loading = true

### Acciones Protegidas (Requieren Login)
- ❤️ Like en obras
- 🔖 Favoritos/Guardados
- 📤 Subir obra
- 🚩 Reportar obra
- ➕ Seguir artista
- 💬 Comentar (si se implementa)

### Modalidad de Protección
**Mirar sin cuenta (desde v1.1.49):** Siguiendo, Notificaciones y Subir obra se abren sin sesión y enseñan su interfaz (`useRequireAuth({ guests: true })` devuelve `guest`; botones en `GuestActions.tsx`). Solo se pide cuenta al hacer algo: publicar, seguir, dar me gusta, guardar o reportar. «Mi perfil» sin sesión lleva a `/login`. Al iniciar sesión con correo se vuelve a la página de antes (`state.returnTo`).

Cuando un usuario sin sesión intenta una acción protegida:
1. Mostrar modal centrado:
   - Título: "Inicia sesión para continuar"
   - Descripción: Descripción de la acción que requiere login
   - Botones: "Iniciar sesión" y "Crear cuenta"
2. Al hacer click:
   - Guardar `returnUrl` en sessionStorage
   - Navegar a `/login` o `/registro`
   - Después de login, regresar a `returnUrl`

```typescript
const handleProtectedAction = async (action: () => Promise<void>) => {
  if (!user) {
    showAuthModal({
      title: 'Inicia sesión para continuar',
      description: 'Necesitas estar registrado para hacer esto',
      onLogin: () => navigate('/login', { state: { returnUrl: location.pathname } }),
      onRegister: () => navigate('/registro', { state: { returnUrl: location.pathname } })
    });
    return;
  }
  await action();
};
```

---

## 🎯 Sistema de Búsqueda

### Búsqueda Global
- Busca por: título, artista, hashtags, username
- Debounce: 400ms
- Resultados en tiempo real en Gallery/Index
- **Si no hay resultados**: Mostrar mensaje "No hay resultados para 'X'". Try another search term"
- Botón "Limpiar búsqueda"

### Búsqueda de Perfiles
- `/u/@username` - Perfil del artista
- Perfil debe mostrar: avatar, bio, works count, followers
- Botón "Seguir" si es otro usuario

---

## 📝 Sistema de Comentarios/Reportes

### Reporte de Obras (🚩)
Flujo:
1. User hace click en bandera en WorkCard/WorkDetail
2. Si no está logado → Modal de auth
3. Si está logado → Modal de reporte con opciones:
   - Derechos de autor (copyright infringement)
   - Contenido +18
   - Contenido ofensivo
   - Spam
   - Otro (abre textarea para motivo personalizado)
4. Al enviar:
   - Insertar en tabla `reports` con `work_id`, `user_id`, `reason`
   - Mostrar toast: "Tu denuncia está siendo revisada por nuestro equipo"
   - Deshabilitar botón de reporte

```typescript
interface Report {
  id: string;
  work_id: string;
  user_id: string;
  reason: 'copyright' | 'adult' | 'offensive' | 'spam' | 'other';
  custom_reason?: string;
  created_at: string;
  status: 'pending' | 'reviewed' | 'dismissed';
}
```

---

## 👥 Sistema de Perfiles y Seguimiento

### Perfil de Usuario
Campos:
- `id` (UUID)
- `username` (UNIQUE, @handle, 3-32 caracteres)
- `display_name` (nombre visible)
- `bio` (hasta 500 caracteres)
- `avatar_url` (imagen de perfil)
- `language_preference` ('es' | 'en')
- `is_verified` (boolean)
- `is_banned` (boolean)
- `created_at`

### Validación de Username
- **UNIQUE**: No permitir dos usuarios con mismo @
- Formato: alfanuméricos + guiones/puntos
- Longitud: 3-32 caracteres
- Validar en cliente Y servidor (Supabase constraint)
- Mostrar error si existe: "Este @ ya está en uso"

### Seguimiento (Follows)
```typescript
interface Follow {
  id: string;
  follower_id: string; // Quien sigue
  following_id: string; // A quien sigue
  created_at: string;
}
```

Páginas relacionadas:
- `/siguiendo` → Feed de obras de usuarios que sigues
- `/u/:username` → Perfil incluye botón "Seguir/Dejar de seguir"

---

## 📱 Sistema de Obras (Works)

### Estructura de Obra
```typescript
interface Work {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  work_type: 'pintura' | 'fotografia' | 'poema' | 'cancion' | 'video';
  file_url: string | null;
  cover_url: string | null;
  lyrics: string | null;
  hashtags: string[];
  is_for_sale: boolean;
  price: number | null;
  status: 'published' | 'removed_policy' | 'removed_user';
  like_count: number;
  view_count: number;
  language: 'es' | 'en';
  created_at: string;
  updated_at: string;
}
```

### Interacciones con Obras
- **Like**: Tabla `likes(user_id, work_id)` - debe contar hacia `works.like_count`
- **Save/Favorito**: Tabla `saves(user_id, work_id)`
- **View**: Incrementar `works.view_count`
- **Report**: Tabla `reports(work_id, user_id, reason)`

### Persistencia de Likes
- Al hacer like/unlike:
  1. Insert/delete en tabla `likes`
  2. Actualizar `work.like_count` INMEDIATAMENTE en cliente
  3. Verificar con SQL trigger que sincronice contador (RLS)

### Edición y Eliminación de Obras
- **Editar**: Solo título, descripción, hashtags
- **Eliminar**: Solo propietario
- Opciones aparecen en:
  - `/u/:username` (tu propio perfil)
  - `/work/:id` (detalles, si eres propietario)

UI para propietario:
```
[Editar] [Eliminar]
```

Al eliminar → Modal con confirmación → Cambiar status a 'removed_user'

---

## 📤 Sistema de Upload

### Flujo de Subida
1. Form con validaciones
2. Upload archivo → `storage/works/{user_id}/{timestamp}.ext`
3. Upload cover (opcional) → `storage/works/{user_id}/covers/{timestamp}.ext`
4. Insert en tabla `works` con `status: 'published'`
5. **Redirigir a `/work/{id}`** - NO a una página de éxito

### Solo obras
MAKWIN es para obras, no para el día a día (no es Instagram). La regla vive en un solo sitio, `client/lib/what-to-upload.ts`, y se repite igual en:
- la ventana «MAKWIN es para obras» (`WhatToUploadSheet`), que sale una vez por cuenta y dispositivo al entrar a subir, y siempre desde «¿Qué puedo subir?»
- el aviso del carrusel al elegir varias fotos: todas de la misma obra, serie, detalles o proceso
- el punto 5 de las Condiciones, «Solo obras»
- el motivo de denuncia «No es una obra» (`no_obra`, viaja en los detalles como los demás motivos nuevos)

### «Cuadro o pieza» y «Fotografía» (v1.1.96)
- `pintura` se llama **«Cuadro o pieza»** (en inglés «Art piece») en todo lo que se ve: es cualquier cosa creada y enseñada en imagen (cuadro, dibujo, escultura, cerámica, miniatura, joya, ropa, tatuaje, cocina o repostería creativa…). En la base de datos sigue siendo `pintura`: no hubo migración y no hay que cambiarlo.
- `fotografia` es solo para cuando la obra es la propia foto. Al subir, una línea bajo los dos botones lo explica (`kinds` en `what-to-upload.ts`).
- En las tarjetas para compartir y en los buscadores se dice «Obra de…», porque puede ser un pastel.
- El portfolio tiene además el oficio `piezas` («Escultura, artesanía y cocina»), que coge las mismas obras `pintura`.

### «Poema o relato» (v1.1.97)
- `poema` se llama **«Poema o relato»** en todo lo que se ve (en las tarjetas para compartir y buscadores, «Texto de…»). El valor guardado no cambia.
- Caben 20.000 letras; el resto de obras, 5.000 de descripción. El tope vive en `shared/work-text.ts`, igual para la web y el servidor.
- Un texto con algún párrafo de más de 100 letras se lee desde la izquierda (`isProse` en `poem-fonts.ts`); un poema sigue centrado. Nadie tiene que elegirlo.

### Actualizar con gente dentro
Cada versión sale entera de golpe (Vercel) y quien tiene la web abierta sigue con la suya: nada de lo que está haciendo se corta. Para que nadie se quede atrás ni pierda nada:
- Cada build deja `/version.json` con su nombre (commit). La página abierta lo mira al volver a ella y cada 10 minutos (`client/lib/app-update.ts`).
- Si hay una versión nueva, se carga **al cambiar de página**, nunca a mitad de algo (subir obra, una ventana abierta, colocar una foto). Volver atrás a la galería no recarga, para no perder por dónde ibas.
- Reglas para cada cambio:
  - Base de datos: solo **añadir** (columnas nuevas con valor por defecto, tablas nuevas). Nada que la versión anterior aún abierta necesite se borra o renombra en la misma versión; se quita en una posterior, cuando ya nadie la usa.
  - API: aceptar lo que mandaba la versión anterior (campos nuevos siempre opcionales). Los motivos de denuncia nuevos ya van en los detalles por esto.
  - Archivos de los usuarios: nunca se borran ni se mueven en una actualización.

### Cuando algo falla (desde v1.1.59)
- **«No ha llegado» nunca es «no hay nada».** Una lista o un perfil que falla enseña `LoadFailed` (con «Reintentar»). Quien lee de la base mira siempre `error` antes de decidir que está vacío.
- **Tras un fallo no se insiste solo.** El scroll sin fin se para hasta que la persona pulsa: antes cada galería abierta pedía 60 veces por segundo a una base caída.
- **Página rota:** `SomethingBroke` rodea las páginas; la barra sigue viva. Si lo que falta es un trozo de una versión anterior, recarga una sola vez.
- **Entrar y volver:** `client/lib/return-to.ts` recuerda una hora la página de la que venías. `AuthModal` vuelve a la página actual si no se le dice otra.
- **Obra a medias:** al ir a iniciar sesión desde «Subir», la obra espera en memoria (`waiting` en `UploadWork.tsx`) y no se cambia de versión mientras.
  - Desde v1.2.1 espera también al salir de cualquier otra forma (atrás del móvil, otro enlace), solo para la misma cuenta y mientras no se cierre la pestaña; un aviso lo dice. En el móvil «Detalles» tiene su propia entrada en el historial (`pasoObra`), así que atrás vuelve a la foto.
  - Salir mientras se envía no la corta: se publica y un aviso ofrece «Verla». Si falla, queda esperando con lo que ya había subido, sin copias dobles.
- **Editar perfil (v1.2.1):** solo se guardan los campos cambiados (`client/lib/only-changed.ts`), para no pisar lo hecho en otro aparato. Tope en la web: biografía 500, nombre 60. En la base de datos no hay tope todavía.
- **Publicar dos veces lo mismo** en 15 minutos (se perdió la respuesta) devuelve la obra que ya existe.
- **Ventanas:** usa `useDialog` (`client/hooks/use-dialog.ts`): foco dentro, Tab en círculo, Escape, y el foco vuelve a su sitio.
- **Google sin contraseña** (desde v1.1.94): al completar la cuenta solo se piden usuario y nombre. `/api/admin-set-password` se queda para las páginas que siguieran abiertas con la versión anterior. Quien quiera contraseña la crea desde el correo o en Ajustes.
- **Datos que no valen** (desde v1.1.94): `SignInFailed.tsx` da la misma respuesta a todos (no dice si el correo tiene cuenta), con enlace al botón de Google (`mountGoogleTwin`: un segundo botón sin volver a preparar Google) y otro para crear una contraseña por correo.
- **Invitación en la obra** (desde v1.1.94): quien mira una obra sin cuenta ve al final «¿Tú también haces arte? Monta tu portfolio». Tras crear la cuenta llega a `/portfolio`.
- **Dentro de TikTok o Instagram** Google no deja iniciar sesión: `client/lib/in-app-browser.ts` y la misma lista en `public/espera/espera.js`.

### Denuncias y revisión (desde v1.1.63)
- Con 3 denuncias la base esconde la obra; el servidor la pone en la cola del panel (`pending_review` + `reported`) y avisa a su artista. Editarla no la devuelve: decide una persona. Al aprobarla, sus denuncias quedan contestadas.
- Un archivo que ya existe no se puede volver a escribir: así nadie cambia una foto después de pasar la revisión.
- Nombres reservados (`makwin`, `soporte`, `admin`…) en `shared/username.ts`.
- Palabras corrientes que esconden un insulto inglés («analógica», «cumpleaños», «Pissarro») van en `ORDINARY_WORDS` de `server/lib/moderation-text.ts`.

### Manejo de Errores de Carga
- Si work no existe inmediatamente:
  - Mostrador "Cargando obra…"
  - Reintentar cada 2 segundos (máximo 3 intentos)
  - Si falla: "Obra no encontrada. Vuelve a intenestilo"

---

## 🌐 Sistema de Idiomas

### Soporte de Idiomas
- **ES** (Español)
- **EN** (English)

### Selección de Idioma
1. **Onboarding**: Primer acceso, presenter selector
2. **Header**: Dropdown con banderas/códigos
3. **Perfil**: Preferencia guardada en `profiles.language_preference`
4. **Persistencia**: 
   - LocalStorage para anónimos
   - DB para usuarios logados

### Traducciones Inteligentes
- Al cambiar idioma:
  - TODO debe cambiar inmediatamente
  - Descripciones de obras MÁS se guardan en idioma original
  - Mostrar badge: "Traducido de [idioma]"

---

## 🎧 Canciones (Songs)

### Fuente de Datos
- Canciones están en `lib/songs.ts` como array estático
- Se combinan con Works del usuario en el feed
- Autor: siempre "MAKWIN"

### Campos de Canción
```typescript
interface Song {
  id: string;
  title: string;
  artist: string; // "MAKWIN"
  description: string;
  coverUrl: string;
  releaseDate: string;
  originalLanguage: 'es' | 'en';
  slug?: string;
}
```

---

## 💼 Portfolio (`/p/:username`)

- **Qué es**: cada artista puede montar un portfolio desde su perfil («Crear mi portfolio»). Al elegir disciplina sale un borrador ya hecho con sus obras, su bio y sus enlaces. Objetivo de fondo: que enviar «tu portfolio MAKWIN» sea lo normal en el mundo del arte, así que tiene que ser cómodo y útil de verdad.
- **La pared** (v1.1.95, `client/lib/wall.ts`, `components/portfolio/Wall.tsx`): las obras se cuelgan en filas que se ajustan solas. Cada obra solo tiene orden y tamaño (`size`: s, m, l = 2, 3 o 6 partes de una fila de 6); nunca una posición propia, así que nada se puede descolocar en ninguna pantalla ni en papel. Las imágenes salen siempre enteras. `placeAll` (editor, píxeles) y `rowWidth` (visitantes y PDF, CSS) hacen la misma cuenta: si cambia una, cambia la otra.
- **Editor**: es la misma página; el dueño la toca y ya. Mantener pulsado (móvil) o arrastrar (ratón) mueve una obra; tocarla abre su tamaño en la barra de abajo; la esquina la agranda; cualquier texto se toca y se escribe (también el nombre de cada obra, que solo cambia en el portfolio, y el título de cada parte). «⋯» mueve, oculta o quita una parte. Deshacer y rehacer todo (`useHistory.ts`, Cmd/Ctrl+Z). Lo que falta se ofrece al final, nunca como cajas vacías.
- **Ver como libro** (`?libro=1`, `Book.tsx`): la misma pared, una fila por página; se pasa con la mano, las flechas o el teclado. No hay nada que configurar.
- **Partes**: Obras (de su perfil, con nota «año · técnica · medidas»), Sobre mí, Trayectoria (exposiciones, créditos, premios…), Archivos (audio con reproductor propio, vídeo, fotos y PDF), Enlaces (Spotify y YouTube se ven dentro), Prensa y Texto libre.
- **Aspecto** (`LOOKS` en `client/lib/portfolio.ts`): siete aspectos ya combinados (Sala, Catálogo, Noche, De tu obra, Cartel, Piedra, Estreno) y 6 colores de detalle. «De tu obra» saca un color oscuro de una obra (`art-color.ts`, `design.color`); no hay color libre. Los portfolios de antes conservan sus letras y su fondo (`clasico`, `galeria`, `moderno`).
- **PDF** («Descargar PDF», o imprimir desde el navegador): sale lo que ven los demás, con el mismo fondo, de borde a borde (cada fondo nombra su hoja con `@page pf-<fondo>`). Primero el nombre y el contacto y, seguidas, las obras: ninguna fila se corta entre páginas. Las demás partes tampoco (`data-print="whole"`, regla `keepsTogetherOnPaper`); solo las muy largas continúan, nunca por en medio de una fecha, una cita o un párrafo. Al pie, la marca «MAKWIN | portfolio».
- **Quién lo ve**: Solo yo / Con enlace (`?k=`; se puede crear un enlace nuevo y el viejo deja de ir) / Público (sale en el perfil). «Vista previa» (`?vista=visitante`) enseña al dueño exactamente lo que ven los demás.
- **Datos**: tabla `portfolios` (una fila por artista). Nadie lee la tabla directamente salvo el dueño; los demás pasan por `get_portfolio(username, key)`, que solo devuelve `public_content`.
- **Guardar**: todo pasa por `api/publish-work.ts` (`?action=portfolio` PUT/DELETE, `?action=portfolio-key` POST), sin función nueva (Vercel Hobby tiene 12 como máximo). El servidor limpia todo (`cleanPortfolio` en `shared/portfolio.ts`): solo obras propias, solo archivos de su carpeta, solo enlaces web, palabras prohibidas fuera.
- **Revisión**: fotos y vídeos nuevos se revisan solos en segundo plano; hasta que pasan, solo los ve el dueño («Revisando…»). `public_content` se recalcula al terminar.
- **Autoguardado**: 0,5 s después del último cambio y, como mínimo, cada 2,5 s mientras se escribe sin parar; no reenvía si no cambió nada. Al cambiar de app, bloquear el móvil o cerrar, envía al momento (`keepalive`). Cada cambio se guarda también en el dispositivo (`localStorage`, `makwin:portfolio-draft:<id>`): si no llegó al servidor, se recupera y se envía al abrir de nuevo. Si falla, reintenta a los 3, 6, 12… s (máx. 30 s) y al volver la conexión, con un solo aviso.
- **Espacio**: se guarda sin partes vacías (`compactPortfolio` / `expandPortfolio`), y cuando lo que ven los demás es igual que el portfolio entero, `public_content` es solo `{"same": true}` y `get_portfolio` devuelve `content` (migración `20261121120000_portfolio_compact.sql`). Más o menos la mitad de espacio.
- **Archivos**: van a `<id>/portfolio/` en la carpeta del artista. Borrar el portfolio no borra los archivos.

## 📊 Sistema de Favoritos/Guardados

### Página `/favoritos`
- Mostrar todas las obras guardadas por el usuario
- Same layout como Gallery
- Si no hay favoritos: Mensaje "Aún no tienes obras guardadas"
- Botón para guardar desde cualquier obra

---

## ⚙️ Configuración de Perfil

### Página `/configuracion`
Secciones:
1. **Email** (solo mostrar)
2. **Cambiar Contraseña** - Campos para nueva contraseña + confirmar
3. **Preferencia de Idioma** - Selector ES/EN
4. **Resetear vía Email** - Botón para enviar link
5. **Cerrar Sesión** - Botón
6. **Eliminar Cuenta** (Zona de Peligro)
   - Modal con confirmación
   - Countdown de 5 segundos antes de poder eliminar
   - Explicar qué se borra: perfil, obras, historial

### Validaciones
- Contraseña mínimo 6 caracteres
- Las contraseñas deben coincidir
- Errores/éxito: Mostrar debajo de cada sección
- Spinner mientras procesa

---

## 🔌 APIs y Funciones Supabase

### RPC Functions (server-side logic)
- `get_feed(p_user_id, p_limit, p_offset)` → Works + ranking
- `get_user_works(p_user_id, p_limit)` → Works de un usuario
- `get_saved_works(p_user_id, p_limit)` → Obras guardadas

### Row Level Security (RLS)
- Solo propietario puede editar/eliminar su obra
- Solo propietario puede ver reports de su obra
- Likes/saves son privadas del usuario

---

## 📧 Email Templates

### Reset Password Email
Usar html/css professional con:
- Logo/branding MAKWIN (colores negros)
- CTA prominente "Resetear Contraseña"
- Link es válido 24 horas
- Es de UN SOLO USO
- Incluir email del usuario en plantilla

---

## 🧪 Testing Checklist

Ver `TESTING_GUIDE.md` para guía completa.

---

## 📝 Notas para Futuros Agentes IA

### Convenciones de Código
- TypeScript con tipos explícitos
- Components en `client/components/`
- Pages en `client/pages/`
- Hooks en `client/hooks/`
- Utilities en `client/lib/`
- Styles: TailwindCSS + CSS variables HSL

### Estado Global Necesario
- Auth context: `user`, `profile`, `loading`, `signOut`, `resetPassword`
- I18n context: `language`, `t(key)`

### Databases/Tablas Principales
- `profiles` - Usuarios
- `works` - Obras
- `likes` - Me gusta
- `saves` - Favoritos
- `follows` - Seguimiento
- `reports` - Denuncias

### URLs Importantes
- Staging: `makwin.vercel.app` (auto-deploy desde main)
- Supabase: proyecto privado del equipo
- GitHub: `MAKWIN95/makwin` (rama main)

---

## 📧 Infraestructura de Email (OFICIAL Y OPERATIVA)

### Estado
✅ **Completamente funcional y desplegado en producción**

### Stack Utilizado
```
DNS Provider:          Cloudflare (primario, DNSSEC desactivado)
Envío SMTP:            Resend (verificado con makwin.art)
Recepción:             Cloudflare Email Routing
Cliente Manual:        Gmail (alias SMTP - NO es arquitectura)
```

### Direcciones de Email Activas
```
help@makwin.art        ← Soporte general
contact@makwin.art     ← Contacto general
business@makwin.art    ← Consultas comerciales
press@makwin.art       ← Relaciones con prensa
no-reply@makwin.art    ← Transaccional automatizado (futuro backend)
```

### Flujo Arquitectónico (Production)
```
INBOUND:
└─ Email externo → makwin.art
   ├─ DNS MX: Cloudflare
   └─ Email Routing: Reenvía a Gmail central

OUTBOUND (Manual):
└─ Respuesta desde Gmail
   ├─ Using: Gmail SMTP alias
   └─ From: help@makwin.art / contact@ / business@ / press@

OUTBOUND (Automatizado - Futuro):
└─ Cuando backend/auth esté implementado
   ├─ From: no-reply@makwin.art
   ├─ Via: Resend API
   ├─ Usecase: Auth emails, password reset, notifications
   └─ Config: Env vars en Vercel/Supabase
```

### Configuración DNS (Cloudflare)
```
MX Records:           ✓ Configurados
SPF Record:           ✓ Configurado (include:resend.com)
DKIM Record:          ✓ Configurado (resend._domainkey)
DMARC Policy:         ✓ Configurado (p=none)
Email Routing Rules:  ✓ 5 direcciones activas
```

### Environment Variables (Vercel)
```
RESEND_API_KEY        ✓ Configurado
RESEND_FROM           ✓ Configurado (help@makwin.art por defecto)
RECIPIENT_EMAIL       ✓ Configurado (Gmail central)
```

### Importante: Arquitectura Oficial
⚠️ **Gmail es CLIENTE, NO ARQUITECTURA**
```
❌ No confundir Gmail como dependencia del backend
✅ Gmail solo es cliente operativo para gestión manual
✅ La arquitectura real es: Cloudflare + Resend + dominio propio
```

### Integración Backend (Futuro Próximo)
Cuando se implementen:
- Autenticación/signup
- Password reset
- Email verification
- Notificaciones transaccionales
- Newsletters automáticas

**Utilizar obligatoriamente:**
```
From: no-reply@makwin.art
Provider: Resend API
Method: POST endpoint en /api/send-email o serverless function
Config: Variables env en Vercel
Auth: API key from environment
```

### Ejemplo de Uso Futuro (Pseudocódigo)
```typescript
// En /api/send-email o serverless function
import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

await resend.emails.send({
  from: 'no-reply@makwin.art',  // Dominio verificado
  to: user.email,
  subject: 'Verify your email',
  html: emailTemplate,
  // headers, tags, etc
});
```

### Directrices para Desarrollo Futuro
Cuando implementes cualquier funcionalidad relacionada con:
- Formularios de contacto
- Authentication
- Password reset
- Email verification
- Transactional emails
- Notificaciones
- Automatizaciones

**DEBES asumir esta infraestructura como la oficial:**
✅ Usar Resend API con no-reply@makwin.art
✅ Configurar en environment variables
✅ Seguir best practices (no hacks, no dependencias Gmail)
✅ Documentar integración en código

**NO debes:**
❌ Crear dependencias en Gmail SMTP manual
❌ Usar soluciones temporales/hacks
❌ Agregar providers redundantes
❌ Implementar sin documentar

### Referencias
- Dominio: makwin.art (Cloudflare DNS)
- Resend Dashboard: https://resend.com/domains
- Cloudflare Email Routing: Dashboard → makwin.art → Email Routing
- Docs: Ver EMAIL_INFRASTRUCTURE_GUIDE.md para detalles técnicos

## Estadísticas propias (v1.1.88)

- `public/contador.js` lo cargan la web, la sala de espera y las guías (solo en el dominio real). Manda a `POST /__v` la página (sin `?` ni `#`), la web de origen, las acciones (`makwinCola`) y el tiempo con la página a la vista.
- `server/visitas/visitas.ts`, llamado al principio de `middleware.ts`, guarda cada línea en Redis, en una lista por día de Madrid (`visitas:AAAA-MM-DD`, 13 meses, con tope por persona y por día). Sin cookies ni IP: la marca de visitante es una firma que cambia cada día. No cuenta robots.
- `GET /__v/datos?dia=&desde=` y `GET /__v/totales` solo contestan a la llave del dueño (en el código está su SHA-256; la llave vive en su Mac). Las lee la app de escritorio «MAKWIN Estadísticas» (`docs/herramientas/estadisticas/`).
- `/?nocontar=1` deja ese navegador fuera de las estadísticas; `/?nocontar=0` lo devuelve.
- Los aparatos del equipo no cuentan (v1.2.0): va por navegador, no por wifi. `/?nocontar=1`, o haber abierto la web como administrador (`makwin:admin-hint`), deja la marca en `localStorage` y en la cookie `makwin_no_contar` (400 días, se renueva en cada visita; el servidor la pone y con ella no apunta nada). Las demás personas de su casa cuentan. No cubre los navegadores de dentro de Instagram o TikTok.
- Umami sigue en paralelo, ahora sin mandar nunca lo que va detrás de `#` (podía ser una clave de sesión).
