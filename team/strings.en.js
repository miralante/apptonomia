/* Apptonomia — team page texts (EN).
   Registered in the shared engine (assets/js/i18n.js). The markup keys are the dotted
   paths, for example data-i18n="team.teamTitle". Same keys as strings.es.js. */
window.App = window.App || {};
if (window.App.i18n) {
  App.i18n.register({
    team: {
      pageTitle: 'Apptonomia — Who builds it',
      pageDescription: 'Who maintains Apptonomia and how to contribute to the project.',
      teamTitle: 'Who builds it',
      tagline: 'Apptonomia is the metaproject that ties together the seven siblings of the suite. Open-source software (GNU AGPL v3.0), maintained by a distributed network of people. Here is who is behind it and how to help.',
      techTeamTitle: 'Technical team',
      techTeamText: 'Maintains the apptonomia.uk portal code, the integrations between the seven siblings, the technical accessibility and the continuous integration. Usually works through pull requests and review on GitHub.',
      clinicTeamTitle: 'Clinical and education team',
      clinicTeamText: 'Support professionals, special-education teachers, school psychologists and speech therapists who test the apps with their population and bring real-world criteria about how they fit into a session, a class or a support plan.',
      outreachTeamTitle: 'Outreach and sustainability team',
      outreachTeamText: 'Communications, foundations and public administrations who spread the suite, fund its maintenance, or coordinate community forks for groups with specific needs.',
      howHelpTitle: 'How to help',
      howHelpText: 'Pull requests to any of the seven open repositories, translate to more languages, test with real users and report issues, or spread the word among centres, professionals and families. Any form of help counts.'
    }
  }, 'en');
}
