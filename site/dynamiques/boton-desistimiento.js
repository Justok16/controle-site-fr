// La page espagnole du bouton de rétractation : la loi espagnole (BOE), qui s'applique le 25 janvier 2027.
import { enClair, nombre } from '../gabarit.js';
import { PAYS, PHRASES, barres, copier, demonstration, ecartees, enPage, fiches, mesure, message, pageDuPays, tableauDesPays } from '../retractation-page.js';
import { ACCUSES } from '../scripts/communs/accuse.js';

const JOUR = '2027-01-01';
const LEY = 'https://www.boe.es/buscar/act.php?id=BOE-A-2007-20555';
const articulo = (n) => `${LEY}#a${n}`;
const DECRETO = 'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-24702';
const CONVALIDACION = 'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-27041';
const DIRECTIVA = 'https://eur-lex.europa.eu/eli/dir/2023/2673/oj/spa';
const EUROPA = '../en/eu-withdrawal-button-checker.html';

const FORMULARIO = `<h1>Desistir del contrato</h1>
<p>Tiene 14 días naturales desde que recibe su pedido (si es un servicio o contenido digital, desde que lo contrata) para cambiar de idea, sin dar ningún motivo.</p>
<form method="post" action="/desistimiento">
  <label for="nombre">Nombre y apellidos</label>
  <input id="nombre" name="nombre" autocomplete="name" required>
  <label for="pedido">Número de pedido o de contrato</label>
  <input id="pedido" name="pedido" required>
  <label for="correo">Correo electrónico para el acuse de recibo</label>
  <input id="correo" name="correo" type="email" autocomplete="email" required>
  <button type="submit">Confirmar desistimiento</button>
</form>`;
const ACUSE = ACCUSES.es({ nom: '[nombre y apellidos]', commande: '[número de pedido]', courriel: '[correo electrónico]', jour: '[fecha]', heure: '[hora]', retour: '[dirección de devolución]', produit: '[Solo si es un producto] ', boutique: '[nombre de la tienda]' });

const PLATAFORMAS = [
  ['<a href="https://developer.woocommerce.com/2026/08/27/order-withdrawal-woocommerce-11-1/" hreflang="en">WooCommerce</a>', 'Desde la versión 11.1 (septiembre de 2026), la opción «Desistimiento de pedidos» crea la página, el formulario, el último botón y el acuse de recibo. Viene desactivada: actívela en <b>WooCommerce &gt; Ajustes &gt; Avanzado &gt; Características</b>. Después, añada usted el enlace, por ejemplo al pie de página, y compare los textos con los de esta página.', 'WooCommerce'],
  ['<a href="https://help.shopify.com/en/manual/compliance/legal/eu-right-of-withdrawal" hreflang="en">Shopify</a>', 'Active las devoluciones y cancelaciones de autoservicio, con un plazo de al menos 14 días, y ponga un enlace claro a ellas. Según Shopify, estas reglas pueden ayudar a cumplir el requisito: compruebe el resto con los pasos de esta página.', 'Shopify'],
  ['<a href="https://support.wix.com/es/article/mostrar-un-botón-de-cancelación-de-pedidos-en-tu-sitio">Wix</a>', 'Cree una página con un formulario y un botón que la abra. Cambie el texto propuesto, «Cancelar contrato», por el de la ley, y compruebe que el cliente recibe el acuse de recibo.', 'Wix'],
  ['<a href="https://support.squarespace.com/hc/es/articles/46757991027213">Squarespace</a>', 'Añada un bloque de formulario al pie de página, en modo «lightbox»: se convierte en un botón. El acuse de recibo tiene que enviarlo usted.', 'Squarespace'],
  ['<a href="https://www.siteground.com/es/kb/habilitar-boton-desistimiento">SiteGround</a>', 'Para las tiendas hechas con el editor de SiteGround: vaya a <b>Site Admin &gt; Inicio &gt; Editar sitio web</b>, haga clic en el pie de página y active «Mostrar enlace para desistir del contrato». El formulario ya está hecho.'],
];

const FAQ = [
  ['¿Desde cuándo es obligatorio el botón de desistimiento en España?', 'Desde el 25 de enero de 2027. Lo establece el Real Decreto-ley 44/2026, de 24 de noviembre, que añade el artículo 106 bis a la Ley General para la Defensa de los Consumidores y Usuarios. El 19 de junio de 2026 es la fecha de la directiva europea, que España incorporó más tarde.'],
  ['¿Qué texto debe llevar el botón de desistimiento?', 'El enlace o botón debe decir «desistir del contrato aquí», y el último botón, «confirmar desistimiento». La ley admite otras palabras si son equivalentes, inequívocas y fáciles de leer. «Derecho de desistimiento» o «Devoluciones» no dicen que se pueda desistir ahí.'],
  ['¿Basta con un enlace o tiene que ser un botón?', 'La ley habla de una «función de desistimiento», sin imponer un botón, y la directiva europea cita expresamente los hipervínculos. Un enlace sirve si está destacado, se lee bien y es fácil de encontrar. Lo importante viene después: el formulario, la confirmación y el acuse de recibo.'],
  ['¿Se puede pedir al cliente que inicie sesión?', 'No, si puede comprar sin cuenta. El artículo 106 bis prohíbe pedir más pasos o datos que los necesarios para identificar al consumidor y el contrato, y desistir nunca puede ser más complejo que comprar.'],
  ['¿Se puede preguntar el motivo?', 'Puede preguntarlo, pero sin obligar a responder. Solo hacen falta el nombre, los datos del contrato y el correo electrónico para el acuse de recibo.'],
  ['¿Es obligatorio para autónomos y tiendas pequeñas?', 'Sí. El artículo 106 bis no prevé ninguna excepción por el tamaño del negocio. Lo que cuenta es vender en línea a consumidores productos o servicios con derecho de desistimiento.'],
  ['¿Y si solo vendo a empresas (B2B)?', 'No hace falta, siempre que quede claro que un consumidor no puede comprar. El derecho de desistimiento protege a los consumidores.'],
  ['¿El botón sustituye al modelo de formulario de desistimiento?', 'No. Hay que seguir dando ese modelo y la información sobre el derecho de desistimiento antes de la compra. El botón se añade a lo anterior.'],
  ['¿Cuánto tiempo debe estar visible?', 'Durante todo el plazo de desistimiento: 14 días naturales como mínimo, o más si su tienda ofrece un plazo mayor. Lo más sencillo es dejarlo siempre al pie de página.'],
  ['¿Puede equivocarse la herramienta?', 'Sí. Lee el código de diez páginas como máximo, sin cuenta de cliente. No ve un botón que un script añada después ni un enlace guardado en la zona de clientes, y no sabe si sus productos están exentos. Le dice dónde mirar; usted decide.'],
];

const PAISES = { Germany: 'Alemania', Italy: 'Italia', France: 'Francia', Spain: 'España', Netherlands: 'Países Bajos' };
const desde = (pais) => enClair(PAYS.liste.find((p) => p.pays === pais).date, 'es');

export default () => {
  const e = mesure('Spain');
  const a = mesure('Germany');
  return pageDuPays({
    langue: 'es', jour: JOUR,
    titre: 'Botón de desistimiento: compruebe gratis su tienda online',
    description: 'Obligatorio en España desde el 25 de enero de 2027. Compruebe gratis si su tienda online tiene el botón de desistimiento y copie los textos que faltan.',
    h1: '¿Tiene su tienda online el botón de desistimiento?',
    nomCourt: 'Botón de desistimiento',
    chapo: 'Quien compra en línea debe poder desistir en línea, con un enlace claro. Escriba la dirección de su tienda: la herramienta busca el enlace, el formulario y la frase de las condiciones de venta.',
    adresse: { nom: 'Dirección de su tienda', exemple: 'www.mi-tienda.es', bouton: 'Buscar el botón' },
    garantie: 'Gratis. Sin cuenta y sin cookies. También lee tiendas en catalán, gallego y euskera.',
    outil: { nom: 'Comprobador del botón de desistimiento', navigateur: 'Navegador web', description: `Busca en una tienda online la función de desistimiento del artículo 106 bis de la Ley General para la Defensa de los Consumidores y Usuarios, obligatoria en España desde el 25 de enero de 2027: enlace, formulario, botón de confirmación y condiciones de venta. El ${enClair(JOUR, 'es').replace(/\u00a0/g, ' ')}, el ${e.part} % de ${e.boutiques} tiendas españolas mostraba un enlace claro en su página de inicio.` },
    resultat: 'Resultado',
    miseAJour: (fecha) => `Actualizado el ${fecha} por <a href="https://dig16.fr/" hreflang="fr">DIG16</a>.`,
    questions: { id: 'preguntas', nom: 'Preguntas frecuentes' },
    faq: FAQ,
    avis: 'Esta página es una guía, no asesoramiento jurídico. Textos legales leídos en el BOE. En caso de duda, pregunte a un abogado o a la oficina de consumo de su comunidad autónoma.',
    contenu: `<div class="reponse"><p>El botón de desistimiento es obligatorio en España <strong>a partir del 25 de enero de 2027</strong> para las tiendas online que venden a consumidores. El artículo 106 bis de la Ley General para la Defensa de los Consumidores y Usuarios pide cuatro cosas: un enlace visible («desistir del contrato aquí»), un formulario breve, un botón «confirmar desistimiento» y un acuse de recibo con fecha y hora.</p></div>
<h2 id="fecha">¿Junio de 2026 o enero de 2027?</h2>
<p>Muchas guías dan el 19 de junio de 2026. Es la fecha de la <a href="${DIRECTIVA}">directiva europea</a>, pero una directiva no obliga directamente a las tiendas: cada país tiene que incorporarla a su legislación. España lo ha hecho con el <a href="${DECRETO}">Real Decreto-ley 44/2026</a>, publicado en el BOE el 25 de noviembre de 2026 y en vigor dos meses después. El Congreso <a href="${CONVALIDACION}">lo convalidó</a> en diciembre.</p>
<p><strong>¿Vende también a otros países?</strong> Allí puede ser obligatorio ya: en Alemania, Francia e Italia desde el ${desde('Germany')}, en Austria desde el ${desde('Austria')}. En Portugal no hemos encontrado ninguna ley aprobada. Las fechas de ${PAYS.liste.length} países están en <a href="${EUROPA}#dates" hreflang="en">nuestra página sobre la Unión Europea</a>, en inglés.</p>
<h2 id="copiar">Textos para copiar</h2>
<p>Las palabras del enlace, las del último botón y la frase de las condiciones son las de la ley. El formulario y el correo los hemos escrito nosotros.</p>
<p>Pruebe el ejemplo: cambie el nombre o el pedido y confirme. No se envía nada.</p>
${demonstration({
    langue: 'es', boutique: 'Cerámica Ejemplo', retour: 'nuestro taller', pied: [['Envíos', 'Condiciones de venta'], ['Contacto']],
    titres: ['1. Un enlace, al pie de cada página', '2. Un formulario de tres líneas', '3. Un acuse de recibo, enseguida'],
    lien: 'Desistir del contrato aquí', confirmer: 'Confirmar desistimiento', champs: ['Nombre y apellidos', 'Número de pedido', 'Correo para el acuse de recibo'],
    exemple: { nom: 'Ana García', commande: '1042', courriel: 'ana@example.com', jour: '26\u00a0de\u00a0enero\u00a0de\u00a02027', heure: '18:20' },
    copies: ['Copiar el texto del enlace', 'Copiar el texto del botón'], main: 'con la fecha y la hora',
  })}
<h3>La frase para las condiciones de venta</h3>
<div class="apercu"><p>${enPage(PHRASES.es)}</p></div>
${copier(PHRASES.es, 'Copiar la frase')}
<p>Es la frase del modelo oficial de información, en el anexo I, apartado A, de la ley. Añádala a su cláusula de desistimiento y sustituya los corchetes y su contenido por la dirección de la página.</p>
<h3>El formulario</h3>
<pre class="a-copier"><code>${enPage(FORMULARIO)}</code></pre>
${copier(FORMULARIO, 'Copiar el formulario')}
<p>Este código solo muestra el formulario. Falta lo que le envía los datos a usted y responde al cliente. Si su tienda está en una plataforma, rehágalo con su herramienta de formularios: tres campos y las palabras de la ley en el botón.</p>
<h3>El acuse de recibo por correo electrónico</h3>
${message(ACUSE, 'Copiar el correo')}
<p>¿Su tienda está en catalán, gallego o euskera? La ley da estas expresiones en castellano. Use en su lengua unas palabras igual de claras: se admite una «formulación inequívoca equivalente». La información previa a la compra, incluida la frase de las condiciones, debe estar al menos en castellano (<a href="${articulo('98')}">artículo 98.1</a>).</p>
<h2>Lo que pide la ley, paso a paso</h2>
<ol>
<li><strong>Informar antes de la compra.</strong> El cliente debe saber que esta función existe y dónde está (<a href="${articulo('97')}">artículo 97.1.j</a>).</li>
<li><strong>Un acceso visible.</strong> Se lee con facilidad, está destacado y no desaparece en todo el plazo de desistimiento.</li>
<li><strong>Tres datos.</strong> El cliente da o confirma su nombre, los datos del contrato y el medio para recibir la confirmación.</li>
<li><strong>Una confirmación.</strong> Un segundo botón dice «confirmar desistimiento», o algo igual de claro, y nada más.</li>
<li><strong>Un acuse de recibo.</strong> Se envía sin demora indebida, con el contenido de la declaración, la fecha y la hora, en un soporte que el cliente pueda guardar, como un correo electrónico. Un mensaje en la pantalla no basta.</li>
<li><strong>Ni un paso de más.</strong> No se pueden pedir más pasos, datos ni verificaciones que los necesarios para identificar al consumidor y el contrato. Desistir nunca puede ser «más complejo, gravoso o menos accesible» que comprar.</li>
</ol>
<p>Los cinco últimos puntos están en el <a href="${DECRETO}">artículo 106 bis</a>, que se aplica a los contratos a distancia celebrados «mediante una interfaz en línea», es decir, una web o una aplicación.</p>
<h2 id="quien">Quién está obligado</h2>
${fiches(['Su caso', 'Botón de desistimiento'], [
    ['Tienda online abierta a consumidores', '<strong>Sí</strong>, también si es autónomo o una tienda pequeña'],
    ['Curso, suscripción o servicio contratado en línea', '<strong>Sí</strong>, salvo las excepciones de abajo'],
    ['Pedidos solo por teléfono o por correo electrónico', 'No, pero el cliente conserva sus 14 días para desistir'],
    ['Venta solo a empresas', 'No, si queda claro que un consumidor no puede comprar'],
    ['Web sin venta en línea', 'No'],
  ])}
<h3>Ventas sin derecho de desistimiento</h3>
<p>Si solo vende esto, no tiene que añadir el botón:</p>
<ul>
<li>productos hechos a medida o claramente personalizados;</li>
<li>productos que se deterioran o caducan con rapidez, como flores cortadas o alimentos frescos;</li>
<li>alojamiento, alquiler de coches, comidas servidas u ocio, para una fecha o un periodo concretos;</li>
<li>reparaciones urgentes a domicilio que ha pedido el cliente.</li>
</ul>
<p>En otras ventas el derecho existe, aunque el cliente puede perderlo después. <strong>Ahí el botón sigue siendo necesario:</strong></p>
<ul>
<li>productos precintados que no se pueden devolver por salud o higiene, hasta que el cliente los abre;</li>
<li>contenido digital, una vez empezada la descarga o la reproducción, si el cliente aceptó empezar ya y perder el derecho, y usted se lo confirmó;</li>
<li>un servicio, una vez terminado, si el cliente pidió expresamente que empezara y sabía que así perdería el derecho.</li>
</ul>
<p>La lista completa está en el <a href="${articulo('103')}">artículo 103</a>. El <a href="${articulo('93')}">artículo 93</a> excluye además otros contratos, como los viajes combinados o el transporte de pasajeros.</p>
<h2>WooCommerce, Shopify, Wix, Squarespace y SiteGround</h2>
${fiches(['Su plataforma', 'Qué hacer'], PLATAFORMAS)}
<p class="discret">Páginas de ayuda oficiales leídas el ${enClair(JOUR, 'es')}. ¿Usa PrestaShop u otra plataforma? No hemos podido leer su ayuda oficial. Sirve una página con el formulario de arriba, enlazada al pie de todas las demás. Antes de pagar un módulo, compruebe que sigue los pasos de esta página.</p>
<h2 id="estudio">Hemos comprobado ${e.boutiques} tiendas españolas</h2>
<p>El ${enClair(JOUR, 'es')}, unas semanas antes de la fecha, ${e.clair} de ${e.boutiques} tiendas españolas (${e.part} %) mostraban un enlace claro en su página de inicio. En Alemania, donde la obligación ya existe, eran ${a.clair} de ${a.boutiques} (${a.part} %).</p>
${barres(PAISES, (m) => `${m.clair} de ${m.boutiques} tiendas muestran un enlace claro en su página de inicio`, '\u00a0%')}
<details class="methode"><summary>Cómo hemos contado, y los límites</summary>
<p>Para cada país se sortearon ${nombre(3000, 'es')} direcciones entre los dominios nacionales (.es, .de, .fr, .it, .nl) de la clasificación <a href="https://tranco-list.eu/" hreflang="en">Tranco</a> de las webs más visitadas. Nos quedamos con las que tenían carrito y cuya página de inicio pudo leer la herramienta. Un enlace es claro cuando sus palabras dicen para qué sirve, como «desistir del contrato aquí». «Derecho de desistimiento» no basta.</p>
${tableauDesPays(PAISES, ['País', 'Tiendas', 'Enlace claro', 'Enlace poco claro', 'Solo en las condiciones o la ayuda', 'Ningún enlace'], ['País', 'Tiendas', 'Claro', 'Poco claro', 'En otra página', 'Ninguno'])}
<p>Las tiendas sin enlace claro en el código se abrieron otra vez en un navegador de verdad, desde Estados Unidos: puede habérsenos escapado un botón que solo ven los visitantes europeos. Hemos descartado ${ecartees('professionnels')} tiendas que solo venden a empresas y ${ecartees('illisibles')} que no se pudieron abrir en el navegador.</p>
<p>Estas cifras no dicen cuántas tiendas incumplen la ley. Algunas solo venden productos exentos y otras guardan el botón en la zona de clientes. No nombramos ninguna.</p></details>
<h2>Multas y otras consecuencias</h2>
<p>Si el cliente no recibió la información sobre su derecho de desistimiento, tiene <strong>doce meses más</strong> para ejercerlo. Desde el 25 de enero de 2027, esa información incluye dónde está la función. Si se la da en los doce meses siguientes a la entrega (o al contrato, si es un servicio), el plazo termina 14 días naturales después de recibirla (<a href="${articulo('105')}">artículo 105</a>).</p>
<p>Las multas de la ley van de 150 a ${nombre(10000, 'es')} euros para las infracciones leves, de ${nombre(10001, 'es')} a ${nombre(100000, 'es')} para las graves y de ${nombre(100001, 'es')} a ${nombre(1000000, 'es')} para las muy graves; pueden ser mayores según el beneficio obtenido (<a href="${articulo('49')}">artículo 49</a>). La ley no dice en qué nivel entra la falta del botón. Incumplir las normas de la venta a distancia es, en principio, una infracción leve; obstaculizar el desistimiento o no devolver el dinero a tiempo es, en principio, grave (<a href="${articulo('47')}">artículos 47</a> y <a href="${articulo('48')}">48</a>).</p>
<h2>Después del desistimiento</h2>
<p>Usted tiene 14 días naturales, desde que el cliente le comunica que desiste, para devolver todo lo pagado, incluido el envío ordinario, por el mismo medio de pago. Si es un producto, puede esperar a recibirlo o a tener una prueba de su devolución, salvo que se haya ofrecido a recogerlo (<a href="${articulo('107')}">artículo 107</a>). Pasado el plazo, el cliente puede reclamar <strong>el doble</strong> de la suma (<a href="${articulo('76')}">artículo 76</a>).</p>
<p>El cliente devuelve el producto en 14 días naturales. Paga ese envío, salvo si usted aceptó pagarlo o no le avisó de que lo pagaba el cliente. Si es un servicio que empezó antes a petición expresa del cliente, y usted le informó de ello, puede cobrar la parte ya prestada (<a href="${articulo('108')}">artículo 108</a>).</p>`,
  });
};
