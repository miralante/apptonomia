/* Apptonomia — textos del portal (ES).
   Locale-specific file. Loaded unconditionally from index.html;
   script.js picks the active one from App.i18n.
   Las claves son código: misma forma que en strings.en.js (paridad 1:1). */
window.App = window.App || {};
if (window.App.i18n) {
  App.i18n.register({
    /* Names for screen readers. */
    aria: {
      index: 'Índice de esta página',
      suite: 'Suite de proyectos',
      okeymoneySoon: 'Okeymoney — Próximamente',
      ludiaSoon: 'Ludia — Próximamente'
    },
    /* The browser tab, from data-i18n-title on <html>. The Spanish ones equal the static <title>. */
    docTitle: {
      home: 'Apptonomia — Suite de apps para aprender a tu ritmo',
      about: 'Apptonomia — Presentación de la suite',
      legal: 'Apptonomia — Protección de datos'
    },
    core: {
      skipToContent: 'Ir al contenido',
      aboutApp: 'Sobre la app',
      /* The header name of the shared chrome (suite-chrome.js). The engine blanks
         a missing key, so the landing names itself here in both locales. */
      chrome: { appName: 'Apptonomia' }
    },
    meta: {
      description: 'Portal a la suite Apptonomia: Calculia, Memofun, Okeymoney, Sinonimia, Teclatlon, Routime y Ludia.'
    },
    home: {
      title: 'Apptonomia',
      tagline: '¿Qué vas a hacer ahora?',
      /* Badge for the siblings that are not yet shipped (Okeymoney, Ludia).
         Replaces the clickable link with a non-interactive card so the URL
         is no longer reachable from the portal even though the domain
         still resolves. */
      comingSoon: 'Próximamente',
      comingSoonHelp: 'Esta aplicación aún no está disponible.',
      /* Badge for the siblings that are reachable but still unfinished
         (Calculia, Routime). Their card keeps the link and the domain, so
         the visitor can open the app and see the concept; the badge says
         out loud that it is a demo. */
      demoBadge: 'Demo',
      demoBadgeHelp: 'Demo: puedes entrar a ver el concepto, pero la aplicación todavía está en pruebas.'
    },
    tags: {
      math: 'Matemáticas',
      study: 'Estudio',
      life: 'Vida diaria',
      words: 'Palabras',
      keyboard: 'Teclado',
      activities: 'Actividades',
      chess: 'Juegos adaptados'
    },
    projects: {
      calculia: 'Cálculo y razonamiento lógico con actividades cortas y visuales para el día a día.',
      memofun: 'Tarjetas de memoria para aprender a tu ritmo.',
      okeymoney: 'Dinero y autonomía cotidiana, paso a paso.',
      sinonimia: 'Diccionario en lectura fácil con sinónimos y pictogramas.',
      teclatlon: 'Mecanografía con el teclado físico del ordenador.',
      routime: 'Actividades cotidianas para entrenar mente y habilidades.',
      ludia: 'Juegos adaptados: aprende, practica y juega a tu ritmo.'
    },
    legal: {
      pageTitle: "Protección de datos",
      tagline: "Sin registro. Sin cookies. Sin analítica.",
      lead: "Apptonomia no pide tus datos personales. Todo lo que guarda vive únicamente en este dispositivo. Aquí explicamos, en detalle, qué se guarda y por qué.",
      navResponsible: "Quién trata tus datos",
      navData: "Qué guardamos",
      navRights: "Tus derechos",
      navMinors: "Todas las edades",
      navContact: "Cambios y contacto",
      responsibleTitle: "Quién trata tus datos",
      responsibleP1: "Apptonomia es una suite desarrollada de forma independiente. No hay ningún servidor propio que reciba o almacene tus datos: la aplicación es un conjunto de páginas estáticas que se ejecutan en tu navegador.",
      responsibleP2a: "El código fuente completo es público y auditable en el ",
      responsibleP2Link: "repositorio de GitHub",
      responsibleP2b: ". Cualquier pregunta sobre esta página puede plantearse abriendo un issue allí.",
      dataTitle: "Qué guardamos y por qué",
      dataP1: "La suite Apptonomia funciona sin cuentas, sin cookies y sin analítica: no sabemos quién eres ni cómo usas la aplicación.",
      dataP2: "Tus ajustes y tu progreso se guardan en el localStorage de tu navegador, en tu propio dispositivo, y nunca se envían a ningún servidor.",
      dataP5: "Además, el navegador guarda una copia de la aplicación para usarla sin conexión. Esa copia no contiene datos personales.",
      dataP3: "Nunca guardamos: nombre, contraseñas, fallos, tiempo empleado, número de intentos, comparaciones con otras personas ni historiales de uso detallados.",
      dataP4: "Esta información se guarda mientras no se borre, y sirve únicamente para que el progreso no se pierda al cerrar la aplicación.",
      rightsTitle: "Tus derechos y cómo ejercerlos",
      rightsP1: "Como todo lo guardado está en tu dispositivo y no en un servidor, tú tienes el control directo: puedes verlo, cambiarlo o borrarlo en cualquier momento, sin pedírnoslo a nosotros.",
      rightsP2: "También puedes borrar estos datos borrando los datos de navegación de tu navegador para este sitio, desde su configuración.",
      minorsTitle: "Todas las edades y capacidades",
      minorsP1: "La suite Apptonomia está pensada para que la use de forma autónoma cualquier persona, sin importar su edad ni sus capacidades.",
      minorsP2: "Como la aplicación no recoge datos personales en ningún servidor, no es necesario el consentimiento de nadie para tratar datos: no hay ningún tratamiento que autorizar. Sí recomendamos la supervisión habitual que una familia o un profesional haga sobre el uso de cualquier dispositivo.",
      contactTitle: "Cambios y contacto",
      contactP1: "Esta página puede actualizarse si cambia la suite. El historial de cambios es público en el repositorio de GitHub.",
      contactP3a: "Para preguntas sobre esta página, abre un issue en el ",
      contactP3Link: "repositorio de GitHub",
      contactP3b: ".",
      footerPortal: "Volver al portal"
    },
    about: {
      pageTitle: 'Presentación de la suite',
      backToCover: 'Menú',
      backHome: 'Menú',
      tagline: 'Una suite de aplicaciones para aprender a tu ritmo.',
      lead1: 'Apptonomia es la ',
      leadStrong: 'suite de siete aplicaciones web',
      lead2: ' pensada para que las personas tipo aprendan por sí mismas, sin presión y con respeto a su privacidad.',
      navOrigin: 'El origen',
      navPrinciples: 'Los principios',
      navTech: 'Cómo está hecha',
      navLudia: 'Ludia: juegos adaptados',
      navCollaborate: 'Cómo ayudar',
      originTitle: 'El origen',
      originP1a: 'Apptonomia nace de una pregunta que se repite al final de cada sesión de apoyo: ',
      originP1em: '¿qué pasa entre una sesión y la siguiente?',
      originP2: 'La persona tipo practica con el profesional que la acompaña en la consulta, pero después está sola en casa, en el colegio o en su tiempo libre. Queríamos un conjunto de herramientas que respetase esa autonomía, que diese seguridad a las familias y que sirviese a ese profesional como complemento entre sesiones, no como sustituto.',
      originP3: 'Esta suite es el resultado: siete aplicaciones autónomas (Calculia, Memofun, Okeymoney, Routime, Sinonimia, Teclatlon y Ludia), todas en Lectura Fácil, todas accesibles, todas pensadas para que la persona usuaria pueda usarlas a su propio ritmo.',
      principlesTitle: 'Los principios que no negociamos',
      principlesIntro: 'Estas ideas están escritas primero en el código y después en los textos. Si una decisión las rompe, esa decisión está mal.',
      principleAutonomyTitle: '🤲 Autonomía real',
      principleAutonomyText: 'La persona usuaria puede usar las aplicaciones sin un profesional al lado. Si necesita ayuda constante, algo no está bien resuelto.',
      principleNoPressureTitle: '🚫 Sin presión',
      principleNoPressureText: 'Nada de cronómetros, ni "game over", ni puntuaciones negativas. El error se responde con ánimo y se puede reintentar sin límite.',
      principlePrivacyTitle: '🔒 Privacidad por defecto',
      principlePrivacyText: 'Sin registro, sin cookies, sin analítica, sin cuentas. Todo el progreso se guarda únicamente en el dispositivo de la persona.',
      principleEasyReadTitle: '📖 Lectura Fácil',
      principleEasyReadText: 'Frases cortas, una idea por frase, vocabulario cotidiano. Cero tecnicismos en la interfaz que ve la persona usuaria.',
      principleAccessibilityTitle: '♿ Accesibilidad universal',
      principleAccessibilityText: 'Botones grandes, alto contraste, audio solo cuando la gamificación o el diseño de la actividad lo requiera, navegación completa por teclado, y respeto al modo de pocas animaciones del sistema.',
      principleSoberTechTitle: '🧱 Tecnología sobria',
      principleSoberTechText: 'HTML, CSS y JavaScript sin frameworks. Funciona sin internet y se puede instalar como aplicación. Código abierto, en un repositorio público.',
      techTitle: 'Cómo está hecha',
      techIntro1: 'Apptonomia es una ',
      techIntroStrong: 'suite de aplicaciones web instalables (PWA)',
      techIntro2: ' compuesta por más de 250 páginas HTML estáticas entre todas las apps.',
      techItem1Label: 'Sin servidor propio',
      techItem1Text: 'cada app es un conjunto de archivos servidos por un hosting estático. No hay backend, ni bases de datos, ni API propia.',
      techItem2Label: 'Funciona sin conexión',
      techItem2Text: 'una vez instaladas, abren aunque no haya internet gracias al service worker y al caché local de cada app.',
      techItem3Label: 'Persistencia solo en',
      techItem3Text: 'el progreso (estrellas, niveles completados, ajustes) vive en el navegador del dispositivo. Nunca se envía a ningún sitio.',
      techItem4Label: 'Sin frameworks ni build step',
      techItem4Text1: 'JavaScript clásico compatible con navegadores antiguos y con el protocolo',
      techItem4Text2: '. Pensado para que un técnico novel pueda leer y modificar una actividad sin sorpresas.',
      techItem5Label: 'Código abierto (licencia GNU AGPL v3.0)',
      techItem5Text: 'cualquiera puede leerlo, auditarlo y proponer mejoras. Las decisiones de producto están escritas en cada repositorio, no en presentaciones cerradas.',
      techItem6Label: 'Internacionalización desde el inicio',
      techItem6Text: 'cada texto vive en un archivo por idioma. Hoy la suite está disponible en español de España e inglés.',
      techItem7Label: 'Dependencias externas: ninguna',
      techItem7Text: ', excepto la descarga de las fuentes tipográficas Atkinson Hyperlegible y Nunito (usadas por su alta legibilidad).',
      ludiaTitle: 'Ludia: juegos adaptados paso a paso',
      ludiaIntro: 'Ludia es el catálogo de juegos de la suite: ocho juegos con reglas visuales, ejercicios y partidas, para avanzar a tu propio ritmo. Sigue los mismos principios que el resto (autonomía, sin presión, accesibilidad cognitiva) y añade dos bloques específicos: lo que aporta el juego y las estrategias de adaptación para que sea jugable por todos los públicos.',
      ludiaBenefitsTitle: '🧠 Beneficios principales',
      ludiaBenefit1: '<strong>Desarrollo cognitivo:</strong> mejora la memoria, la atención, el razonamiento lógico y la capacidad de resolver problemas.',
      ludiaBenefit2: '<strong>Autonomía y autoestima:</strong> ofrece un espacio de ocio y superación personal donde cada jugador avanza según su propio potencial.',
      ludiaAdaptationsTitle: '♿ Estrategias de adaptación',
      ludiaAdaptation1: '<strong>Apoyos visuales:</strong> tableros con colores contrastados, fichas más intuitivas o esquemas gráficos que expliquen el movimiento de cada pieza.',
      ludiaAdaptation2: '<strong>Simplificación de reglas:</strong> reducción inicial del número de piezas o de normas complejas para introducir el juego de forma progresiva.',
      authorshipP1a: 'Apptonomia y las siete aplicaciones de la suite son una iniciativa de ',
      authorshipP1b: ', un estudio independiente que trabaja en proyectos abiertos con impacto social y educativo.',
      authorshipP2: 'Las aplicaciones se construyen con la participación de personas tipo, familias, profesionales de apoyo y profesorado, que prueban cada cambio y revisan el contenido antes de que llegue a producción.',
      authorshipP3: 'El código, el texto y las decisiones se publican en abierto para que cualquier persona o equipo pueda auditarlos, aprender de ellos y adaptarlos a otros contextos.',
      collaborateTitle: 'Cómo ayudar',
      collaborateIntro: 'Apptonomia es un proyecto abierto. Hay formas de colaborar que no requieren programar:',
      collaborateItem1Label: 'Probar y compartir feedback',
      collaborateItem1Text: 'las familias, profesionales y personas usuarias que prueban las aplicaciones y cuentan qué funciona y qué no, son la pieza clave del proyecto. Los errores de Lectura Fácil, los tonos poco amables y las actividades que cuesta entender se detectan usándolas.',
      collaborateItem2Label: 'Proponer actividades o contenido',
      collaborateItem2Text: 'si una habilidad no está cubierta o se trabaja de una forma mejorable, se puede proponer contenido nuevo. La descripción la valida un profesional antes de pasar a código.',
      collaborateItem3Label: 'Revisar contenido',
      collaborateItem3Text: 'traducciones, ejemplos culturalmente adecuados, explicaciones accesibles. La interfaz que ve la persona usuaria es en Lectura Fácil y se beneficia especialmente de ojos ajenos.',
      collaborateItem4Label: 'Contribuir código',
      collaborateItem4Text: 'los repositorios de la suite son públicos. Cambios pequeños (un icono, una traducción, una corrección de estilo) y grandes (actividades nuevas, accesibilidad, soporte para más idiomas) se aceptan siempre que respeten los principios del proyecto.',
      collaborateItem5Label: 'Difundir',
      collaborateItem5Text: 'contar que existe. Muchas familias, profesionales y centros no saben que hay herramientas como esta hasta que alguien se la enseña.',
      collaborateOutro1: 'Toda la documentación necesaria para empezar está en los archivos',
      collaborateOutro3: 'y',
      collaborateOutro4: 'de cada repositorio.',
      footerPortal: 'Volver al portal'
    }
  }, 'es');
}
