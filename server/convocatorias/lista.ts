export type Arte = 'pintura' | 'ilustracion' | 'fotografia' | 'escultura' | 'video' | 'poesia' | 'musica';

export interface Convocatoria {
  nombre: string;
  organiza: string;
  artes: Arte[];
  /** What can be sent, in a sentence. */
  que: string;
  /** From when, if it has not opened yet. AAAA-MM-DD. */
  abre?: string;
  /** Last day to enter. AAAA-MM-DD, with the hour in Spain if the rules give it. */
  cierra: string;
  hora?: string;
  premio: string;
  /** What it costs and how it is sent, always said: nobody is told to go and look. «Sin coste» when the
   *  rules say so; «Las bases no piden ningún pago» when they explain everything and ask for nothing. */
  coste: string;
  quien: string;
  /** True when somebody living outside Spain can enter: what a visitor from America needs to know first. */
  fuera?: boolean;
  /** What you give away, winning and not winning: the part nobody reads. */
  cedes: string;
  ia?: string;
  ojo?: string;
  bases: string;
  /** The day the rules were read. */
  comprobada: string;
}

/**
 * Each one read in its own rules or on the organiser's page, never copied from a listing. The past
 * ones leave the page by themselves; they can stay here. Adding one without having read its rules
 * is worse than not having it: somebody will prepare a work for it.
 */
export const CONVOCATORIAS: Convocatoria[] = [
  {
    nombre: 'VIII Premi d’Il·lustració Jaime Arcos Requena', organiza: 'La Ment Encantada d’Antella', artes: ['ilustracion'],
    que: 'Una ilustración digital original, firmada, a 300 ppp o más.', cierra: '2027-01-07', hora: '23:59', premio: '600 € y una estatuilla', coste: 'Sin coste',
    quien: 'Mayores de 18 que vivan en España', cedes: 'La obra ganadora se puede reproducir con tu nombre para promoción sin ánimo de lucro. Quien no gana no cede nada, pero todas las obras se enseñan el día del premio.',
    ia: 'Prohibida', ojo: 'La obra no puede estar publicada ni premiada: si la has subido a una red, pregunta antes.',
    bases: 'https://www.mundoarti.com/concursos/CJO4429/viiie-premi-d-il-lustraci-jaime-arcos-requena/', comprobada: '2026-12-25',
  },
  {
    nombre: 'XIII Concurso de Artes Plásticas Dcoop', organiza: 'Dcoop', artes: ['pintura', 'escultura', 'ilustracion'],
    que: 'Pintura de hasta 90 cm por lado, grabado y escultura de hasta 70 cm y 10 kg. Solo obra física.', cierra: '2027-01-08', hora: '23:59', premio: '3.500 € pintura, 3.500 € escultura, 4.000 € grabado y 1.500 € a una obra de tema agroalimentario', coste: 'Sin coste',
    quien: 'Mayores de 18 que vivan en España', cedes: 'La obra ganadora pasa a ser de Dcoop, con sus derechos de reproducción. Las que no ganan hay que recogerlas en dos meses.',
    ia: 'Prohibida', bases: 'https://www.mundoarti.com/concursos/CVC5017/xiii-concurso-de-artes-plsticas-dcoop-2027/', comprobada: '2026-12-25',
  },
  {
    nombre: '#lens27', organiza: 'LENS Escuela de Artes Visuales, Madrid', artes: ['fotografia'],
    que: 'Un PDF de hasta 8 MB con 15 a 20 fotos de un proyecto, un texto de 200 palabras y tu biografía en 150.', cierra: '2027-01-10', hora: '23:59', premio: 'Exposición individual en Madrid en otoño de 2027, con hasta 1.500 € para producirla', coste: 'Sin coste',
    fuera: true, quien: 'Mayores de 18, de cualquier país', cedes: 'Los finalistas dejan usar sus fotos, con su nombre, para difundir la convocatoria y la exposición.',
    ia: 'Te preguntan si la has usado', bases: 'https://lensescuela.es/convocatoria-fotografia-lens27/', comprobada: '2026-12-25',
  },
  {
    nombre: 'Premio Internacional de Artes Visuales IDEA, Vila d’Amer', organiza: 'IDEA Associació Cultural', artes: ['pintura', 'ilustracion', 'fotografia'],
    que: 'Una obra única de pintura, dibujo, foto, grabado, collage o técnica mixta.', cierra: '2027-01-10', premio: '3.500 € y 1.500 €', coste: 'Sin coste apuntarse, por MundoArti. Si quedas entre las 20 obras finalistas, llevarla a Amer y recogerla lo pagas tú',
    fuera: true, quien: 'Mayores de 18, de cualquier país', cedes: 'Las dos obras premiadas se quedan en la colección de quien organiza, aunque los derechos siguen siendo tuyos. Todos los que se apuntan dejan usar la imagen de su obra 15 años para difundir el premio, sin venderla.',
    ia: 'Solo como ayuda, y hay que decirlo', ojo: 'No se admiten obras con cristal: si va protegida, con metacrilato.', bases: 'https://www.ideagc.com/wp-content/uploads/2026/11/BASES-CASTELLANO-IDEA.pdf', comprobada: '2026-12-26',
  },
  {
    nombre: 'Premio Kreadoras', organiza: 'Kreadoras y Fundación Nadine', artes: ['pintura', 'ilustracion', 'fotografia'],
    que: 'Una obra física (pintura, dibujo, collage, ilustración, foto analógica) o de arte digital.', cierra: '2027-01-10', hora: '23:59', premio: '650 € y 150 € en material por categoría, y exposición en Madrid', coste: 'Sin coste, pero las finalistas pagan embalaje, transporte y marco',
    fuera: true, quien: 'Mujeres artistas mayores de 18, de cualquier país', cedes: 'Todas las que se presentan, ganen o no, dejan usar las imágenes de su obra dos años para difundir el premio. Si se vende en la exposición colectiva, las bases dicen que se quedan el 10 %. Además, cada sala aplica su propia comisión: te la dicen si quedas finalista, para que la aceptes o no.',
    ia: 'Prohibida en obra física; en digital hay que decirlo', bases: 'https://premiokreadoras.com/bases/', comprobada: '2026-12-25',
  },
  {
    nombre: 'Cartel de la Exhibición de Enganches de Sevilla', organiza: 'Real Club de Enganches de Andalucía', artes: ['pintura', 'ilustracion'],
    que: 'Un cartel original de 100 × 70 cm en vertical, con el título, los logotipos y la fecha.', cierra: '2027-01-11', hora: '23:59', premio: '6.000 €', coste: 'Las bases no piden ningún pago. Te apuntas en MundoArti con una foto de la obra. Solo si te seleccionan mandas el original a Sevilla, y ese envío lo pagas tú',
    fuera: true, quien: 'Profesionales de las artes plásticas mayores de 18, de cualquier país, solos o en grupo', cedes: 'Dejas usar tu nombre y la imagen de la obra para promocionar el concurso. Las bases no dicen quién se queda el original ni los derechos del cartel que gana: pregúntalo en socios@rcea.net antes de enviarlo.',
    ojo: 'El original va montado en bastidor o soporte rígido, sin marco y sin firma.', bases: 'https://www.mundoarti.com/concursos/CYK7424/concurso-internacional-para-seleccionar-el-cartel-anunciador-de-la-xli-exhibicin-de-enganches-de-la-feria-de-sevilla-2027/', comprobada: '2026-12-26',
  },
  {
    nombre: 'V Certamen Nacional de Artes Plásticas CirculArt', organiza: 'European Recycling Platform España', artes: ['pintura', 'escultura', 'fotografia'],
    que: 'Hasta dos obras sobre la economía circular, de 120 cm y 20 kg como máximo.', cierra: '2027-01-12', hora: '23:59', premio: '3.000 €, 2.000 €, 1.000 € y dos de 600 €', coste: 'Sin coste, pero el envío lo pagas tú',
    quien: 'Mayores de 18 que vivan en España', cedes: 'Las premiadas pasan a ser de quien organiza, con sus derechos. Las seleccionadas se pueden publicar en su web, y si no las recoges en 30 días te quedas sin ellas.',
    ojo: 'Al premio se le descuenta un 19 % de impuestos.', bases: 'https://www.mundoarti.com/concursos/CXP8478/v-edicin-certamen-nacional-de-artes-plsticas-circulart/', comprobada: '2026-12-25',
  },
  {
    nombre: 'Festival Panòptic, 9.ª edición', organiza: 'Festival Panòptic, Mataró', artes: ['video'],
    que: 'Un corto de hasta 30 minutos sobre tecnología o vida digital, acabado después del 1 de enero de 2025. De ficción, animación, experimental o documental.', cierra: '2027-02-14', hora: '23:59', premio: '500 € del jurado, 300 € del público y 50 € a cada corto que se proyecte', coste: 'Sin coste por Festhome. También hay un formulario en su web',
    fuera: true, quien: 'Las bases no ponen límite de edad ni de país', cedes: 'Con presentarte les dejas proyectar tu corto en el festival y en pases para promocionarlo, sin ánimo de lucro y avisándote antes. Si lo eligen, pueden usar hasta 30 segundos en su web y sus redes.',
    ojo: 'Si no está en catalán ni en castellano, necesita subtítulos en catalán, castellano o inglés.', bases: 'https://festivalpanoptic.com/es/convocatoria-2027-2/', comprobada: '2026-12-26',
  },
  {
    nombre: 'Premi Ynglada-Guillot de dibujo', organiza: 'Fundació Vila Casas y Fundació Ynglada-Guillot', artes: ['ilustracion', 'pintura'],
    que: 'Un dibujo original en blanco y negro (pluma, tinta, lápiz, pincel, sepia o sanguina), de 40 × 40 a 90 × 90 cm.', abre: '2027-02-15', cierra: '2027-02-28', premio: '5.000 € y hasta tres menciones', coste: 'Las bases no piden ningún pago. Te apuntas en su web. Si quedas finalista, el marco, el envío a Barcelona y la vuelta los pagas tú',
    fuera: true, quien: 'Mayores de 18, de cualquier país', cedes: 'El dibujo premiado se queda para el museo de la academia de Bellas Artes de Barcelona. Los demás hay que recogerlos antes del 31 de julio.',
    ojo: 'No puede haberse presentado antes a otro concurso o exposición.', bases: 'https://www.fundaciovilacasas.com/ca/bases-premi-ynglada-guillot', comprobada: '2026-12-26',
  },
  {
    nombre: 'Officine Social Movie', organiza: 'Officine Social Movie, Arezzo (Italia)', artes: ['video'],
    que: 'Un corto de 3 a 18 minutos sobre solidaridad, inclusión o derechos, hecho desde 2022. Con subtítulos en inglés.', cierra: '2027-04-10', premio: '500 € al mejor corto y varios de 100 y 200 €', coste: '5 €. Se apunta por Festhome, por FilmFreeway o desde su web',
    fuera: true, quien: 'La página no pone límite de país; en los cortos de institutos, desde 16 años', cedes: 'Todos los que se presentan firman que el festival puede usar el material para difundirse.',
    ojo: 'Si lo eligen para la final, tienes que mandar también los subtítulos en italiano.', bases: 'https://www.officinesocialmovie.com/bando/', comprobada: '2026-12-26',
  },
  {
    nombre: 'XXVII Premio Andrés García Madrid', organiza: 'Fundación Sindical Ateneo 1º de Mayo', artes: ['poesia'],
    que: 'Un poema, o varios de una misma serie, de 14 a 70 versos en total. En castellano y con seudónimo.', cierra: '2027-01-18', hora: '23:59', premio: '500 €, 350 € y 200 €', coste: 'Las bases no piden ningún pago. Se manda por correo electrónico a premioagm@gmail.com, en dos archivos: los poemas y tus datos',
    fuera: true, quien: 'Mayores de 18, de cualquier país. No hace falta ir a recogerlo', cedes: 'Los tres premiados se pueden publicar en las revistas de la fundación y de CCOO. Los demás se guardan en su archivo, y te escribirían antes de publicar el tuyo.',
    ia: 'Prohibida', ojo: 'Tiene que ser inédito también en internet, y sin premios anteriores.',
    bases: 'https://www.escritores.org/concursos/Bases%20XXVII%20AGM%202027%20-%2021%20octubre.pdf', comprobada: '2026-12-26',
  },
  {
    nombre: 'Premio Hermanos Argensola 2027', organiza: 'Ayuntamiento de Barbastro', artes: ['poesia'],
    que: 'Un libro de poemas inédito de 300 versos o más, en castellano.', cierra: '2027-01-18', premio: '10.000 € y la publicación del libro', coste: 'Las bases no piden ningún pago. Por internet necesitas certificado digital. Si no tienes, se entrega en un lápiz de memoria por Correos, en un registro público o en un consulado de España',
    fuera: true, quien: 'Mayores de 18, de cualquier país, que no se presenten también a su premio de novela', cedes: 'Si ganas, no cobras derechos de autor por la primera edición: van dentro del premio. Los libros que no ganan se destruyen.',
    ia: 'Prohibida: basta la sospecha para quedar fuera', ojo: 'Si ganas tienes que estar al día con Hacienda y la Seguridad Social, e ir a Barbastro a la entrega y a la presentación: el viaje lo pagas tú y la estancia, ellos.',
    bases: 'https://www.infosubvenciones.es/bdnstrans/GE/es/convocatorias/947841', comprobada: '2026-12-26',
  },
  {
    nombre: 'Convocatoria artística de la Fira Mediterrània', organiza: 'Fira Mediterrània de Manresa', artes: ['musica'],
    que: 'Un concierto o espectáculo que parta de la música tradicional o popular, aunque la lleve a otro sitio.', cierra: '2027-01-19', hora: '24:00', premio: 'Actuar en la feria, del 14 al 17 de octubre, con un pago que se acuerda a partir de lo que pidas', coste: 'Las bases no piden ningún pago. Se rellena un formulario en su web, uno por propuesta',
    fuera: true, quien: 'Artistas y grupos de cualquier país', cedes: 'Pueden usar las fotos y los vídeos que hagan de tu actuación para promocionarse.',
    ojo: 'El alojamiento, en habitación compartida, solo es para quien vive fuera de Cataluña o actúa varios días.',
    bases: 'https://firamediterrania.cat/professionals/convocatoria-artistica-2027', comprobada: '2026-12-26',
  },
  {
    nombre: 'Residencias Eufònic y Lo Pati', organiza: 'Eufònic y Lo Pati, Amposta', artes: ['musica', 'video'],
    que: 'Un proyecto de arte sonoro, música, vídeo o arte digital sobre el Delta del Ebro. Un PDF con la idea en tres páginas como mucho.', cierra: '2027-01-25', premio: '1.050 € de honorarios, de 10 a 15 días de alojamiento, hasta 375 € de comida y hasta 200 € de viaje. Eligen dos proyectos', coste: 'Las bases no piden ningún pago. Se rellena un formulario en su web y se manda el PDF, de hasta 10 MB, a info@eufonic.net',
    quien: 'Artistas que vivan en España', cedes: 'Los derechos siguen siendo tuyos. Pueden enseñar imágenes y fragmentos, con tu nombre.',
    ojo: 'Hay que presentar el resultado en el festival, del 15 al 18 de julio, y moverse por la zona por tu cuenta.',
    bases: 'https://eufonic.net/wp-content/uploads/ES_bases_residencies_eufonic_lo_pati_2027.pdf', comprobada: '2026-12-26',
  },
  {
    nombre: 'XVII Premio Hermanos Machado', organiza: 'Instituto de la Cultura y las Artes de Sevilla y Fundación José Manuel Lara', artes: ['poesia'],
    que: 'Un libro de poemas inédito, de tema y extensión libres, en español. Se manda por correo electrónico.', cierra: '2027-01-31', premio: '4.000 €, publicación en la colección Vandalia y 25 ejemplares', coste: 'Las bases no piden ningún pago. Se manda por correo electrónico a machado@sevilla.org: el libro y la solicitud firmada, en PDF',
    fuera: true, quien: 'Mayores de 18 con nacionalidad de un país de América Latina de lengua española o portuguesa, España, Portugal o Andorra, vivan donde vivan', cedes: 'Si ganas, la Fundación José Manuel Lara lleva los derechos del libro y decide las condiciones del contrato. Lo que no gana se destruye.',
    ojo: 'No puede estar a la vez en otro concurso. Hay que rellenar y firmar una solicitud.',
    bases: 'https://icas.sevilla.org/ficheros/bases-premio-hermanos-machado-2027.pdf', comprobada: '2026-12-26',
  },
  {
    nombre: 'Galería Olivier Debré, programación 2027', organiza: 'Alianza Francesa de Medellín (Colombia)', artes: ['pintura', 'ilustracion', 'fotografia', 'escultura'],
    que: 'Una propuesta de exposición, individual o en grupo, de cualquier arte visual.', cierra: '2027-02-10', premio: 'La galería durante un mes, ayuda para montar y difusión. La página no habla de dinero', coste: 'La página no habla de ningún pago ni dice cómo se manda la propuesta. Pregúntalo en centro@alianzafrancesa.edu.co o por WhatsApp, +57 316 448 9149',
    fuera: true, quien: 'Artistas de Colombia, de América Latina o de países de habla francesa, con o sin trayectoria', cedes: 'La página no habla de ceder nada. Al escribirles, pregunta también si se quedan una parte de lo que vendas y quién asegura las obras.',
    ojo: 'Cierra a las 23:59 de Colombia. Se puede visitar la sala el 20 de enero a las 17:00 y el 28 a las 12:30.',
    bases: 'https://medellin.alianzafrancesa.edu.co/artes_visuales_2027/', comprobada: '2026-12-26',
  },
  {
    nombre: 'VII Premio Antonio Ródenas', organiza: 'Fundación Antonio Ródenas García-Nieto', artes: ['poesia'],
    que: 'Un libro de poemas inédito de 500 a 1.000 versos, en castellano. Dos archivos por correo electrónico: la obra sin tu nombre y tus datos.', cierra: '2027-02-12', hora: '23:59', premio: '6.000 €, publicación en Pre-Textos y 25 ejemplares', coste: 'Las bases no piden ningún pago. Se manda por correo electrónico a premio@fundacionantoniorodenas.com',
    fuera: true, quien: 'Mayores de edad de cualquier país', cedes: 'La editorial publica y vende el libro que gane. Las bases no explican los derechos: pídelo por escrito si ganas.',
    ojo: 'Descartan las obras con faltas de ortografía. Quien gana tiene que ir a la presentación.',
    bases: 'https://www.fundacionantoniorodenas.com/upload/premio/p_far_27.pdf', comprobada: '2026-12-26',
  },
  {
    nombre: 'XXVI Certamen de Poesía Joven Martín García Ramos', organiza: 'Ayuntamiento de Albox y Fundación Martín García Ramos', artes: ['poesia'],
    que: 'Un libro de poemas inédito de 700 a 1.000 versos, en español, por la web de MundoArti.', cierra: '2027-02-12', hora: '23:59', premio: '6.000 € y la publicación del libro', coste: 'Las bases no piden ningún pago. Se manda en PDF por MundoArti, con copia del DNI o pasaporte y una declaración de que es inédito',
    fuera: true, quien: 'Hasta 29 años, de cualquier país', cedes: 'Nada por ganar: los derechos se acuerdan aparte entre tú y la editorial, si quieres.',
    ojo: 'Hay que ir a recogerlo el 17 de abril, salvo que vivas en otro continente.',
    bases: 'https://www.infosubvenciones.es/bdnstrans/GE/es/convocatorias/936461', comprobada: '2026-12-26',
  },
  {
    nombre: 'IX Concurso de Poesía Lugar Común', organiza: 'Lugar Común, Miami', artes: ['poesia'],
    que: 'Un libro de poemas inédito de 48 a 80 páginas, en español. Puedes mandar dos.', cierra: '2027-02-23', premio: '1.500 US$ y el libro traducido al inglés y al italiano, en dos ediciones', coste: 'Sin coste. Se manda por correo electrónico a concursopoesia@lugarcomunmiami.org, en dos archivos: el libro y tus datos',
    fuera: true, quien: 'Cualquier edad y país, si no has publicado más de dos libros de poesía', cedes: 'Si ganas, lo publica su editorial, Alliteration. Las bases no dicen qué pasa después con los derechos: pide el contrato antes de aceptar.',
    bases: 'https://www.escritores.org/concursos/BASES%20-%20IX%20Concurso%20Anual%20de%20Poes%C3%ADa%20Lugar%20Comun.docx.pdf', comprobada: '2026-12-26',
  },
  {
    nombre: 'XXVII Premio Paul Beckett', organiza: 'Fundación Valparaíso', artes: ['poesia'],
    que: 'Un libro de poemas inédito de 500 a 700 versos, en castellano.', cierra: '2027-02-26', hora: '23:59', premio: '1.000 €, publicación en Pre-Textos y 10 ejemplares', coste: 'Las bases no piden ningún pago. Se manda por correo electrónico, en dos PDF: el libro y tus datos',
    fuera: true, quien: 'Autores de cualquier país', cedes: 'Los 1.000 € pagan tus derechos de la primera edición, de 500 libros. Los que no ganan se destruyen.',
    ia: 'Prohibida, y lo comprueban', ojo: 'Quien gana se compromete a ir a la entrega, en Madrid, en julio.',
    bases: 'https://www.escritores.org/recursos-para-escritores/42394-xxvii-premio-paul-beckett-de-poesia', comprobada: '2026-12-26',
  },
  {
    nombre: 'BOmm Connect 2027', organiza: 'Bogotá Music Market, Cámara de Comercio de Bogotá', artes: ['musica'],
    que: 'Tu proyecto musical, con música publicada, un vídeo en directo y tres conciertos que se puedan comprobar.', cierra: '2027-02-28', premio: 'Entrada para dos al mercado, del 7 al 10 de septiembre, reuniones con programadores y sellos, y opción a tocar', coste: 'Sin coste, pero el viaje, el hotel y las comidas los pagas tú',
    fuera: true, quien: 'Solistas y grupos de cualquier país, con dos años de recorrido y todos mayores de 18. También representantes', cedes: 'Con solo apuntarte les das permiso para usar tus canciones, fotos y vídeos cinco años y en todo el mundo, pero solo para promocionar el mercado.',
    bases: 'https://www.bogotamusicmarket.com/convocatoria', comprobada: '2026-12-25',
  },
  {
    nombre: 'Sonora Las Palmas de Gran Canaria', organiza: 'Festival Sonora', artes: ['musica'],
    que: 'Tres canciones propias, de cualquier estilo. Nada de versiones.', cierra: '2027-02-28', premio: '6.000 €, 3.000 € y 1.500 € para grabar o promocionar un disco, y 500 € a cada finalista', coste: 'Las bases no piden ningún pago. Se rellena un formulario en su web, con las canciones, un dossier y el DNI de cada componente. Si llegas a la final desde otra isla, te pagan el viaje y una noche',
    quien: 'Bandas y solistas que vivan en Canarias', cedes: 'Todos los que se apuntan dejan usar sus canciones para promocionar el concurso. De la final se quedan los derechos de la grabación.',
    ojo: 'El dinero no se da en mano: paga un proyecto que ellos tienen que aprobar.',
    bases: 'https://www.festivalsonora.com/bases-legales-2027/', comprobada: '2026-12-26',
  },
  {
    nombre: 'Bienal de Cartel BICeBé', organiza: 'BICeBé, Bienal de Diseño y Cartel Bolivia', artes: ['ilustracion', 'fotografia', 'video'],
    que: 'Hasta 10 carteles impresos y 2 animados, publicados desde abril de 2025 o inéditos. Se mandan por internet.', cierra: '2027-04-02', premio: 'Diploma a los tres primeros de cada categoría y exposición en Bolivia en noviembre. No hay dinero', coste: 'Sin coste, y los carteles los imprimen ellos',
    fuera: true, quien: 'Diseñadores, artistas y fotógrafos de cualquier país. Hay una categoría para estudiantes de 18 a 25', cedes: 'Los carteles se quedan en su archivo, pero los derechos siguen siendo tuyos.',
    ia: 'Prohibida: te pueden pedir los bocetos', ojo: 'Cierra a las 23:59 de Bolivia.',
    bases: 'https://bicebebolivia.com/wp-content/uploads/2026/12/POSTER_CALL_BICeBe2027.pdf', comprobada: '2026-12-25',
  },
  {
    nombre: 'Premio SUR de Fotolibro', organiza: 'ArtexArte, Buenos Aires', artes: ['fotografia'],
    que: 'Un fotolibro publicado entre enero de 2026 y abril de 2027, con 50 ejemplares o más. No valen maquetas.', abre: '2027-02-01', cierra: '2027-04-10', premio: '2.000 US$ y 1.000 US$, y exposición en Buenos Aires en mayo', coste: 'Las bases no piden ningún pago. Pones tú un ejemplar del libro y su envío a Buenos Aires',
    fuera: true, quien: 'Mayores de 18 de cualquier país. También editoriales y libros que te has publicado tú', cedes: 'El ejemplar que mandas no vuelve: se queda en su biblioteca. Pueden usar imágenes del libro para difundir el premio, sin venderlas.',
    ojo: 'No basta con apuntarse: el libro tiene que salir por correo antes del 12 de abril y llegar antes del 23.',
    bases: 'https://artexarte.com.ar/premio-sur-artexarte-fotolibro-2027/', comprobada: '2026-12-26',
  },
  {
    nombre: 'Premio Fundación Andreani 2027', organiza: 'Fundación Andreani, Buenos Aires', artes: ['video', 'escultura', 'fotografia'],
    que: 'Una obra inédita que cruce arte con tecnología o ciencia: arte digital, sonido, robótica, vídeo o instalación.', cierra: '2027-01-31', premio: '10.000, 7.000, 5.000 y 2.000 US$, y tres menciones de 800. Se pagan en pesos argentinos', coste: 'Las bases no piden ningún pago. Te apuntas en su web con fotos o vídeos de la obra. Si te eligen, la entregas tú en Buenos Aires, y no dicen que paguen ese transporte',
    fuera: true, quien: 'Solo artistas argentinos o que lleven dos años viviendo en Argentina, mayores de 18', cedes: 'Los tres primeros premios son una compra: la fundación se queda la obra. En el cuarto premio y las menciones sigue siendo tuya.',
    ojo: 'Inédita quiere decir que no se ha enseñado ni en tus redes.',
    bases: 'https://www.fundacionandreani.org.ar/bases-y-condiciones-(e688)', comprobada: '2026-12-26',
  },
  {
    nombre: 'IX Premio de Poesía Facultad de Filología', organiza: 'UNED', artes: ['poesia'],
    que: 'Una obra inédita de 300 a 1.000 versos, en español, inglés, italiano, francés, alemán, catalán, gallego, vasco, latín o griego.', cierra: '2027-03-15', premio: '1.000 €', coste: 'Las bases no piden ningún pago. Se manda por correo electrónico a premiopoesiafilologia@flog.uned.es, en tres PDF: la obra, tus datos y una declaración firmada',
    fuera: true, quien: 'Mayores de 18, de cualquier país', cedes: 'Todo, si ganas: los derechos de publicación, para cualquier uso y por el tiempo máximo que permite la ley. A cambio, solo los 1.000 €.',
    ia: 'Prohibida, y la pueden comprobar', bases: 'https://www.uned.es/universidad/facultades/en/dam/jcr:40656bc9-01d5-4b29-9521-43e3a74139a3/BASES_%20IX-PREMIO-DE-POESIA.pdf', comprobada: '2026-12-26',
  },
  {
    nombre: 'XLVII Premio Juan Ramón Jiménez', organiza: 'Diputación de Huelva', artes: ['poesia'],
    que: 'Un libro de poemas inédito de 500 versos o más, en español. Solo por la web de la Diputación.', cierra: '2027-02-14', premio: '25.000 €, publicación y 20 ejemplares', coste: 'Las bases no piden ningún pago. Se sube en PDF a la web de la Diputación, sin certificado digital ni DNI',
    fuera: true, quien: 'Personas de cualquier país', cedes: 'Si ganas, la Diputación publica y vende el libro y tú no cobras derechos por esa edición. Tiene cinco años para sacarlo.',
    ojo: 'Las bases dan 60 días desde que salió en el boletín: contamos hasta el 14, algún periódico dice el 15. No lo dejes para el último día, por si falla su web.',
    bases: 'https://www.infosubvenciones.es/bdnstrans/GE/es/convocatorias/947438', comprobada: '2026-12-26',
  },
  {
    nombre: 'VII Concurso de Fotografía de Montaña La Pedriza', organiza: 'Ayuntamiento de Manzanares el Real', artes: ['fotografia'],
    que: 'Hasta 10 fotos de paisaje natural o de actividad en la montaña, de cualquier parte del mundo.', abre: '2027-01-04', cierra: '2027-02-07', hora: '23:59', premio: '1.600 € a la mejor foto, y 300 € y 100 € en cada categoría', coste: 'Sin coste',
    fuera: true, quien: 'Fotógrafos de cualquier país, profesionales o no. Con menos de 16 años, con permiso de tus padres', cedes: 'Solo quien gana: pueden usar la foto para difundir el festival, sin venderla ni pasarla a otros.',
    ia: 'Prohibida', ojo: 'Guarda el archivo RAW: lo piden a los finalistas. No valen fotos con cosas añadidas o borradas ni montajes de varias tomas.',
    bases: 'https://www.infosubvenciones.es/bdnstrans/GE/es/convocatorias/948300', comprobada: '2026-12-25',
  },
  {
    nombre: 'Residencias Agitación científica', organiza: 'Universidad Internacional de Andalucía y CSIC', artes: ['pintura', 'escultura', 'fotografia', 'video', 'musica'],
    que: 'Un proyecto artístico hecho junto a científicos de un centro del CSIC en Andalucía, como el de Doñana o el de Astrofísica de Granada.', cierra: '2027-01-29', hora: '14:00', premio: 'Tres ayudas de 6.000 €, impuestos incluidos, y acompañamiento', coste: 'Las bases no piden ningún pago. Se envía por el registro electrónico de la universidad, en castellano',
    fuera: true, quien: 'Artistas o grupos de cualquier país, con experiencia en el tema del centro que elijan', cedes: 'Las bases piden que la obra sea tuya, y permiso aparte si quieren usar tu imagen o tu voz.',
    ojo: 'Necesitas una carta del centro diciendo que te acoge, y DNI electrónico o certificado digital para enviarlo. Los viajes salen de los 6.000 €.',
    bases: 'https://www.infosubvenciones.es/bdnstrans/GE/es/convocatorias/949270', comprobada: '2026-12-26',
  },
  {
    nombre: 'V Bienal de Artes Visuales Pluri-identitats', organiza: 'Museo de la Universidad de Alicante', artes: ['pintura', 'ilustracion', 'fotografia', 'escultura', 'video'],
    que: 'Una obra de cualquier arte visual que cuestione los límites de la identidad. De momento solo mandas la ficha y una foto.', cierra: '2027-01-08', premio: '1.000 € y dos de 500 €, exposición en el museo y catálogo', coste: 'Las bases no piden ningún pago. Se rellena un formulario en la web del museo. Si te seleccionan, no dicen quién paga el transporte de la obra: pregúntalo en mua.convocatorias@ua.es',
    fuera: true, quien: 'Mayores de 16, de cualquier país, solos o en grupo', cedes: 'Las bases no piden ceder ningún derecho. Si te seleccionan, tu obra sale en el catálogo y te mandan cinco ejemplares.',
    ojo: 'Hay que firmar que estás al día con Hacienda y la Seguridad Social.',
    bases: 'https://www.infosubvenciones.es/bdnstrans/GE/es/convocatorias/934864', comprobada: '2026-12-26',
  },
  {
    nombre: 'XXX Premio Flor de Jara', organiza: 'Diputación de Cáceres', artes: ['poesia'],
    que: 'Un libro de poemas de 500 a 1.000 versos, en castellano. Puede haberse publicado hasta un 20 % en revistas o internet.', cierra: '2027-01-29', hora: '23:59', premio: '6.000 € y la publicación del libro', coste: 'Las bases no piden ningún pago. Se rellena un formulario en certamenes.dip-caceres.es y se sube el libro en PDF',
    fuera: true, quien: 'Mayores de edad, de cualquier país', cedes: 'Los derechos de la primera edición, en exclusiva. Vuelven a ti cuando se agota o, como tarde, un año después de publicarse.',
    ia: 'Prohibida: publican el nombre de quien la use', bases: 'https://www.infosubvenciones.es/bdnstrans/GE/es/convocatorias/941777', comprobada: '2026-12-26',
  },
  {
    nombre: 'Premio Ciudad de Salamanca de Poesía', organiza: 'Fundación Salamanca Ciudad de Cultura y Saberes', artes: ['poesia'],
    que: 'Un libro de poemas inédito de 500 versos o más, en español, por la web de MundoArti. Puedes mandar varios.', abre: '2027-01-18', cierra: '2027-03-12', hora: '13:00', premio: '8.000 €, publicación en Reino de Cordelia y 20 ejemplares', coste: 'Las bases no piden ningún pago. Se sube en PDF, con copia del DNI o pasaporte y una declaración escrita por ti de que cumples las bases',
    fuera: true, quien: 'Mayores de edad, de cualquier país', cedes: 'El premio paga tus derechos de la primera edición. Los libros que no ganan se destruyen.',
    ia: 'Prohibida para escribir; para corregir la ortografía, sí', ojo: 'No puede estar a la vez en otro premio.', bases: 'https://www.infosubvenciones.es/bdnstrans/GE/es/convocatorias/947667', comprobada: '2026-12-26',
  },
  {
    nombre: 'XX Premio Blas de Otero-Ángela Figuera', organiza: 'Fundación Blas de Otero y Ayuntamiento de Bilbao', artes: ['poesia'],
    que: 'Un libro de poemas inédito de 500 a 850 versos, en castellano o en euskera.', abre: '2027-03-15', cierra: '2027-05-30', premio: '5.500 € en cada idioma', coste: 'Las bases no piden ningún pago. Se manda por la web del Ayuntamiento de Bilbao, en PDF, con una declaración firmada de que no has usado IA',
    fuera: true, quien: 'Mayores de 18, de cualquier país', cedes: 'Mucho, si ganas: publicar, vender y traducir el libro en todo el mundo, sin pagarte nada más. En exclusiva, dos años.',
    ia: 'Prohibida para escribir; hay que firmarlo', bases: 'https://www.infosubvenciones.es/bdnstrans/GE/es/convocatorias/949999', comprobada: '2026-12-26',
  },
  {
    nombre: 'World Press Photo 2027', organiza: 'World Press Photo, Ámsterdam', artes: ['fotografia'],
    que: 'Fotoperiodismo o foto documental: una foto suelta, una historia o un proyecto largo, con los textos en inglés.', cierra: '2027-01-13', hora: '13:00', premio: 'Hasta 11.000 €, y tus fotos en su exposición por todo el mundo', coste: 'Sin coste. Se manda por la plataforma Picter',
    fuera: true, quien: 'Fotógrafos profesionales de cualquier país. Tienes que demostrarlo: un carné de prensa, algo publicado en 2025 o 2026 con tu nombre, o una carta de un medio', cedes: 'Los derechos siguen siendo tuyos. Si ganas, pueden usar tus fotos sin pagarte en la exposición, el libro y su promoción. Si no ganas, guardan una copia pequeña en un archivo que no es público.',
    ia: 'Prohibida, también para rellenar o ampliar la foto', ojo: 'Si llegas a la final te piden el archivo original de la cámara. Con el móvil, solo fotos en modo normal: nada de HDR ni retrato.',
    bases: 'https://www.worldpressphoto.org/contest/entry-rules', comprobada: '2026-12-28',
  },
  {
    nombre: 'Abriendo las puertas 2027', organiza: 'Instituto de Cultura del Municipio de Chihuahua (México)', artes: ['pintura', 'escultura', 'fotografia', 'ilustracion', 'video'],
    que: 'Una propuesta de exposición, individual o en grupo, con la mayoría de las obras ya terminadas (el 80 % o más).', cierra: '2027-02-01', premio: 'Una exposición en los museos municipales, con montaje, difusión e inauguración. No hablan de dinero', coste: 'Las bases no piden ningún pago. Te apuntas con un formulario en internet. Si te eligen, llevar y recoger las obras lo pagas tú, y el seguro también',
    fuera: true, quien: 'Artistas, diseñadores, fotógrafos y artesanos, solos o en grupo. Las bases no piden vivir en Chihuahua', cedes: 'Si te eligen, pueden usar tu obra para difundir la exposición mientras dure el acuerdo. No se quedan ninguna.',
    ojo: 'Cierra a las 23:59 de Chihuahua. Las obras no se pueden haber enseñado antes en esa ciudad.',
    bases: 'https://drive.google.com/file/d/1j-7Iut6FoijDVRP3wvR2rzJ-XrS9P431/view', comprobada: '2026-12-28',
  },
  {
    nombre: 'IV Premio de Álbum Ilustrado Elia Barceló', organiza: 'Premium Editorial, Sevilla', artes: ['ilustracion'],
    que: 'Un álbum inédito de fantasía o ciencia ficción para niños de 3 a 8 años, de 28 a 36 páginas, en español o inglés. Bastan 8 dobles páginas acabadas, el boceto del resto y el texto entero.', cierra: '2027-02-26', premio: '3.200 € a cuenta de tus derechos y la publicación. Puede haber una mención de 1.000 €', coste: 'Las bases no piden ningún pago. Se manda por correo electrónico',
    fuera: true, quien: 'Mayores de 18, de cualquier país: una persona sola, o quien escribe y quien ilustra juntos', cedes: 'Si ganas, cedes en exclusiva los derechos de explotación del álbum en todo el mundo, traducciones y audiovisual incluidos, y cobras un 15 % de cada venta cuando supere el anticipo. Se comprometen a no usar los proyectos que no ganan.',
    ojo: 'Puede estar a la vez en otros premios. El dinero llega al entregar el álbum completo.',
    bases: 'https://editorialpremium.es/bases-iv-premio-internacional-de-album-ilustrado-de-fantasia-y-ciencia-ficcion-elia-barcelo/', comprobada: '2026-12-28',
  },
  {
    nombre: 'VI Premio de Álbum Ilustrado Ciudad de Fuengirola', organiza: 'Ayuntamiento de Fuengirola y OQO Editora', artes: ['ilustracion'],
    que: 'Un proyecto de álbum infantil inédito, en cualquier lengua: dos ilustraciones terminadas, los bocetos de 14, 16 o 20 y un texto de hasta 1.000 palabras.', cierra: '2027-02-28', premio: '10.000 € a cuenta de tus derechos y la publicación. Puede haber un accésit de 4.000 €', coste: 'Las bases no piden ningún pago. Se manda en papel por correo certificado, y el envío lo pagas tú. Desde fuera de España, mándalo también por correo electrónico',
    fuera: true, quien: 'Mayores de 18, de cualquier país, que no lo hayan ganado antes', cedes: 'Si ganas, cedes la explotación del álbum en exclusiva, con contratos de 15 años. Si no ganas, la editorial tiene preferencia durante un año para proponerte publicarlo, y el ayuntamiento puede exponer tu proyecto.',
    ia: 'Prohibida', ojo: 'No devuelven nada: manda copias, no originales. No puede estar a la vez en otro premio.',
    bases: 'https://www.escritores.org/concursos/BASES_2027_VI%20PREMIO%20INTERNACIONAL%20DDE%20%C3%81LBUM%20ILUSTRADO%20CIUDAD%20DE%20FUENGIROLA%202027.pdf', comprobada: '2026-12-28',
  },
  {
    nombre: 'Cartel de las Fiestas de San Juan de Coria', organiza: 'Ayuntamiento de Coria (Cáceres)', artes: ['ilustracion', 'pintura'],
    que: 'Un cartel original e inédito de 50 × 70 cm en vertical, montado en cartón pluma, sobre sus fiestas de San Juan, que son taurinas. Puedes mandar varios.', cierra: '2027-03-05', hora: '14:00', premio: '1.200 €', coste: 'Las bases no piden ningún pago. El cartel se entrega en el ayuntamiento o se envía, y el envío lo pagas tú',
    fuera: true, quien: 'Mayores de 18, de cualquier país', cedes: 'El ayuntamiento se queda el cartel ganador y lo puede usar para anunciar las fiestas, pero los derechos siguen siendo tuyos. Todos los carteles se exponen; los que no ganan se recogen del 18 al 31 de mayo.',
    ojo: 'Si lo envías, tiene que llegar como mucho tres días después de mandarlo. Sin tu nombre en el paquete: solo un lema.',
    bases: 'https://www.infosubvenciones.es/bdnstrans/GE/es/convocatorias/950468', comprobada: '2026-12-28',
  },
];
