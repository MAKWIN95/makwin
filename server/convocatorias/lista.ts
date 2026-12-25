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
  /** Only when the rules or the organiser say so; otherwise left out and shown as «mira las bases». */
  coste?: string;
  quien: string;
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
    quien: 'Mayores de 18, de cualquier país', cedes: 'Los finalistas dejan usar sus fotos, con su nombre, para difundir la convocatoria y la exposición.',
    ia: 'Te preguntan si la has usado', bases: 'https://lensescuela.es/convocatoria-fotografia-lens27/', comprobada: '2026-12-25',
  },
  {
    nombre: 'Premio Internacional de Artes Visuales IDEA, Vila d’Amer', organiza: 'IDEA Associació Cultural', artes: ['pintura', 'ilustracion', 'fotografia'],
    que: 'Una obra única de pintura, dibujo, foto, grabado, collage o técnica mixta.', cierra: '2027-01-10', premio: '3.500 € y 1.500 €', coste: 'Sin coste',
    quien: 'Mayores de 18, de cualquier país', cedes: 'Las dos obras premiadas se quedan en la colección de quien organiza. De las demás no hemos podido leer las condiciones: míralas en las bases.',
    bases: 'https://www.ideagc.com/idea-mundoarti/', comprobada: '2026-12-25',
  },
  {
    nombre: 'Premio Kreadoras', organiza: 'Kreadoras y Fundación Nadine', artes: ['pintura', 'ilustracion', 'fotografia'],
    que: 'Una obra física (pintura, dibujo, collage, ilustración, foto analógica) o de arte digital.', cierra: '2027-01-10', hora: '23:59', premio: '650 € y 150 € en material por categoría, y exposición en Madrid', coste: 'Sin coste, pero las finalistas pagan embalaje, transporte y marco',
    quien: 'Mujeres artistas mayores de 18, de cualquier país', cedes: 'Todas las que se presentan, ganen o no, dejan usar las imágenes de su obra dos años para difundir el premio. Si se vende en la exposición, se quedan el 10 %.',
    ia: 'Prohibida en obra física; en digital hay que decirlo', bases: 'https://premiokreadoras.com/bases/', comprobada: '2026-12-25',
  },
  {
    nombre: 'Cartel de la Exhibición de Enganches de Sevilla', organiza: 'Real Club de Enganches de Andalucía', artes: ['pintura', 'ilustracion'],
    que: 'Un cartel original de 100 × 70 cm en vertical, con el título, los logotipos y la fecha.', cierra: '2027-01-11', hora: '23:59', premio: '6.000 €',
    quien: 'Profesionales de las artes plásticas, mayores de 18', cedes: 'No hemos podido leer las bases completas. En un cartel lo normal es ceder los derechos: compruébalo antes.',
    bases: 'https://rcea.net/noticias/el-arte-y-la-tradicion-se-dan-cita-en-el-concurso-del-cartel-de-la-exhibicion-de-enganches-de-sevilla-2027/', comprobada: '2026-12-25',
  },
  {
    nombre: 'V Certamen Nacional de Artes Plásticas CirculArt', organiza: 'European Recycling Platform España', artes: ['pintura', 'escultura', 'fotografia'],
    que: 'Hasta dos obras sobre la economía circular, de 120 cm y 20 kg como máximo.', cierra: '2027-01-12', hora: '23:59', premio: '3.000 €, 2.000 €, 1.000 € y dos de 600 €', coste: 'Sin coste, pero el envío lo pagas tú',
    quien: 'Mayores de 18 que vivan en España', cedes: 'Las premiadas pasan a ser de quien organiza, con sus derechos. Las seleccionadas se pueden publicar en su web, y si no las recoges en 30 días te quedas sin ellas.',
    ojo: 'Al premio se le descuenta un 19 % de impuestos.', bases: 'https://www.mundoarti.com/concursos/CXP8478/v-edicin-certamen-nacional-de-artes-plsticas-circulart/', comprobada: '2026-12-25',
  },
  {
    nombre: 'Festival Panòptic, 9.ª edición', organiza: 'Festival Panòptic, Mataró', artes: ['video'],
    que: 'Un corto de ficción, animación, experimental o documental acabado después del 1 de enero de 2025.', cierra: '2027-02-14', premio: '500 € del jurado, 300 € del público y 50 € a cada corto que se proyecte',
    quien: 'La página no pone límite de edad ni de país', cedes: 'La página no lo dice y el enlace a las bases no funcionaba: pregúntalo.',
    bases: 'https://festivalpanoptic.com/convocatoria-2027/', comprobada: '2026-12-25',
  },
  {
    nombre: 'Premi Ynglada-Guillot de dibujo', organiza: 'Fundació Vila Casas y Fundació Ynglada-Guillot', artes: ['ilustracion', 'pintura'],
    que: 'Un dibujo original en blanco y negro (pluma, tinta, lápiz, pincel, sepia o sanguina), de 40 × 40 a 90 × 90 cm.', abre: '2027-02-15', cierra: '2027-02-28', premio: '5.000 € y hasta tres menciones',
    quien: 'Mayores de 18, de cualquier país', cedes: 'El dibujo premiado se queda para el museo de la academia de Bellas Artes de Barcelona. Los demás hay que recogerlos antes del 31 de julio.',
    ojo: 'No puede haberse presentado antes a otro concurso o exposición.', bases: 'https://www.fundaciovilacasas.com/ca/bases-premi-ynglada-guillot', comprobada: '2026-12-25',
  },
  {
    nombre: 'Officine Social Movie', organiza: 'Officine Social Movie, Arezzo (Italia)', artes: ['video'],
    que: 'Un corto de 3 a 18 minutos sobre solidaridad, inclusión o derechos, hecho desde 2022. Con subtítulos en inglés.', cierra: '2027-04-10', premio: '500 € al mejor corto y varios de 100 y 200 €', coste: '5 €',
    quien: 'La página no pone límite de país; en los cortos de institutos, desde 16 años', cedes: 'Todos los que se presentan firman que el festival puede usar el material para difundirse.',
    bases: 'https://www.officinesocialmovie.com/bando/', comprobada: '2026-12-25',
  },
];
