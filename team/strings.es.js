/* Apptonomia — textos de la página de equipo (ES).
   Registrados en el motor compartido (assets/js/i18n.js). Las claves del marcado son
   las rutas con punto, por ejemplo data-i18n="team.teamTitle". */
window.App = window.App || {};
if (window.App.i18n) {
  App.i18n.register({
    team: {
      pageTitle: 'Apptonomia — Quiénes la hacen',
      pageDescription: 'Quién mantiene Apptonomia y cómo contribuir al proyecto.',
      teamTitle: 'Quiénes la hacen',
      tagline: 'Apptonomia es el metaproyecto que une los siete hermanos de la suite. Software libre (GNU AGPL v3.0), mantenido por una red distribuida de personas. Aquí explicamos quién hay detrás y cómo ayudar.',
      techTeamTitle: 'Equipo técnico',
      techTeamText: 'Mantiene el código del portal apptonomia.uk, las integraciones entre los siete hermanos, la accesibilidad técnica y la integración continua. Suele trabajar vía pull requests y revisión en GitHub.',
      clinicTeamTitle: 'Equipo clínico y educativo',
      clinicTeamText: 'Profesionales de apoyo, maestros de educación especial, psicopedagogos y logopedas que prueban las apps con su población y aportan criterios reales sobre cómo encajan en una sesión, una clase o un plan de apoyo.',
      outreachTeamTitle: 'Equipo de divulgación y sostenibilidad',
      outreachTeamText: 'Comunicación, fundaciones y administraciones públicas que difunden la suite, financian su mantenimiento o coordinan forks comunitarios para colectivos con necesidades específicas.',
      howHelpTitle: 'Cómo ayudar',
      howHelpText: 'Pull requests a cualquiera de los siete repositorios abiertos, traducción a más idiomas, prueba con población real y reporte de incidencias, o difusión entre centros, profesionales y familias. Cualquier forma de ayuda cuenta.'
    }
  }, 'es');
}
