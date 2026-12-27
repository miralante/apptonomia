/* {{DISPLAY_ES}} — textos de la interfaz, en español (fuente de verdad).
   Las claves son código y van en inglés. strings.en.js debe tener las mismas
   claves: scripts/checks/check.js falla si no coinciden. */
window.App = window.App || {};
if (window.App.i18n) {
  App.i18n.register({
    core: {
      appName: '{{DISPLAY_ES}}',
      chrome: { appName: '{{DISPLAY_ES}}' },
      understood: 'Entendido',
      next: 'Siguiente →',
      nextAria: 'Siguiente',
      back: 'Menú de {{DISPLAY_ES}}',
      moreGoal: 'A por más',
      starEarned: '¡Has ganado una estrella!',
      roundComplete: '¡Has terminado!',
      rest: 'Llevas un buen rato. Puedes descansar si quieres.',
      skipToContent: 'Ir al contenido'
    },
    home: {
      title: '{{DISPLAY_ES}}',
      intro: 'Bienvenida. Aquí irá el contenido de la app.',
      start: 'Empezar',
      greeting: 'Hola. ¿Qué quieres hacer hoy?'
    },
    activity: {
      title: 'Actividad de ejemplo',
      instruction: 'Lee la pregunta y elige una respuesta.',
      hintLabel: 'Pista:'
    },
    hub: {
      title: 'Grupo de actividades',
      instruction: 'Elige qué quieres practicar.'
    },
    feedback: {
      success: '¡Muy bien!',
      encourage: 'Casi. ¡Inténtalo otra vez!'
    },
    stars: {
      reached: 'Ya tienes {n} estrellas',
      goal: 'A por las {n} estrellas'
    },
    achievementNew: 'Nuevo logro: {name}.',
    celebration: {
      title: '¡Ronda completada!'
    },
    notFound: {
      title: 'Página no encontrada',
      body: 'Esta página no existe. La página principal sigue disponible.',
      home: 'Ir a la página principal'
    },
    about: {
      title: 'Sobre la app',
      body: '{{DISPLAY_ES}} es una app web gratuita de la suite Apptonomia. Funciona en el navegador, sin registro y sin anuncios.'
    },
    legal: {
      title: 'Protección de datos',
      body: '{{DISPLAY_ES}} no envía tus datos a ningún servidor. Lo que haces se guarda solo en este navegador. No hay cuentas, ni analítica, ni publicidad.',
      rights: 'Puedes ver, cambiar o borrar lo guardado en cualquier momento, sin pedírnoslo a nosotros. Puedes hacerlo desde el icono de engranaje de la cabecera.',
      contact: 'Para cualquier duda, escribe a {{SUPPORT_EMAIL}}.'
    },
    config: {
      title: 'Ajustes',
      intro: 'Aquí puedes ver y borrar lo que {{DISPLAY_ES}} guarda en este navegador.',
      stored: 'Datos guardados: {n}',
      empty: 'No hay datos guardados.',
      clear: 'Borrar los datos de {{DISPLAY_ES}}',
      confirm: '¿Seguro? Se borrará el progreso de este navegador. No se puede deshacer.',
      confirmYes: 'Sí, borrar',
      confirmNo: 'No, volver',
      done: 'Datos borrados.'
    }
  }, 'es');
}
