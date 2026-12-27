/* Apptonomia — portal texts (EN).
   Locale-specific file. Loaded unconditionally from index.html;
   script.js picks the active one from App.i18n.
   Same key shape as strings.es.js (1:1 parity). */
window.App = window.App || {};
if (window.App.i18n) {
  App.i18n.register({
    /* Names for screen readers. */
    aria: {
      index: 'Contents of this page',
      suite: 'The apps of the suite',
      okeymoneySoon: 'Okeymoney — Coming soon',
      ludiaSoon: 'Ludia — Coming soon'
    },
    /* The browser tab, from data-i18n-title on <html>. The Spanish ones equal the static <title>. */
    docTitle: {
      home: 'Apptonomia — A suite of apps to learn at your own pace',
      about: 'Apptonomia — Suite presentation',
      legal: 'Apptonomia — Data protection'
    },
    core: {
      skipToContent: 'Skip to content',
      aboutApp: 'About the app',
      /* The header name of the shared chrome (suite-chrome.js). The engine blanks
         a missing key, so the landing names itself here in both locales. */
      chrome: { appName: 'Apptonomia' }
    },
    meta: {
      description: 'Gateway to the Apptonomia suite: Calculia, Memofun, Okeymoney, Sinonimia, Teclatlon, Routime and Ludia.'
    },
    home: {
      title: 'Apptonomia',
      tagline: 'What are you going to do now?',
      /* Badge for the siblings that are not yet shipped (Okeymoney, Ludia).
         Replaces the clickable link with a non-interactive card so the URL
         is no longer reachable from the portal even though the domain
         still resolves. */
      comingSoon: 'Coming soon',
      comingSoonHelp: 'This app is not available yet.',
      /* Badge for the siblings that are reachable but still unfinished
         (Calculia, Routime). Their card keeps the link and the domain, so
         the visitor can open the app and see the concept; the badge says
         out loud that it is a demo. */
      demoBadge: 'Demo',
      demoBadgeHelp: 'Demo: you can open it to see the concept, but the app is still a work in progress.'
    },
    tags: {
      math: 'Math',
      study: 'Study',
      life: 'Daily life',
      words: 'Words',
      keyboard: 'Keyboard',
      activities: 'Activities',
      chess: 'Adapted games'
    },
    projects: {
      calculia: 'Calculation and logical reasoning through short, visual activities for everyday life.',
      memofun: 'Flashcards to learn at your own pace.',
      okeymoney: 'Money and everyday autonomy, step by step.',
      sinonimia: 'Easy-read dictionary with synonyms and pictograms.',
      teclatlon: 'Touch typing with a physical computer keyboard.',
      routime: 'Everyday activities to train mind and skills.',
      ludia: 'Adapted games: learn, practice and play at your own pace.'
    },
    legal: {
      pageTitle: "Data protection",
      tagline: "No registration. No cookies. No analytics.",
      lead: "Apptonomia does not ask for your personal data. Everything it saves lives only on this device. Here we explain, in detail, what we save and why.",
      navResponsible: "Who processes your data",
      navData: "What we save",
      navRights: "Your rights",
      navMinors: "All ages",
      navContact: "Changes and contact",
      responsibleTitle: "Who processes your data",
      responsibleP1: "Apptonomia is an independently developed suite. There is no server of our own that receives or stores your data: the application is a set of static pages that run in your browser.",
      responsibleP2a: "The full source code is public and auditable in the ",
      responsibleP2Link: "GitHub repository",
      responsibleP2b: ". Any question about this page can be raised by opening an issue there.",
      dataTitle: "What we save and why",
      dataP1: "The Apptonomia suite works without accounts, cookies or analytics: we don’t know who you are or how you use the application.",
      dataP2: "Your settings and progress are saved in your browser’s localStorage, on your own device, and are never sent to any server.",
      dataP5: "The browser also keeps a copy of the application so it can be used offline. That copy does not contain personal data.",
      dataP3: "We never save: name, passwords, failures, time taken, number of attempts, comparisons with other people, or detailed usage histories.",
      dataP4: "This information is kept until it is deleted, and its only purpose is to stop your progress being lost when you close the application.",
      rightsTitle: "Your rights and how to exercise them",
      rightsP1: "Since everything saved lives on your device and not on a server, you have direct control: you can view it, change it or delete it at any time, without asking us.",
      rightsP2: "You can also delete this data by clearing your browser’s site data for this website from its settings.",
      minorsTitle: "All ages and abilities",
      minorsP1: "The Apptonomia suite is designed to be used autonomously by anyone, regardless of age or abilities.",
      minorsP2: "Because the application does not collect personal data on any server, no guardian consent is needed to process data: there is no processing to authorise. We do recommend the usual supervision a family or professional gives to how any device is used.",
      contactTitle: "Changes and contact",
      contactP1: "This page may be updated if the suite changes. The change history is public in the GitHub repository.",
      contactP3a: "For questions about this page, open an issue in the ",
      contactP3Link: "GitHub repository",
      contactP3b: ".",
      footerPortal: "Back to the portal"
    },
    about: {
      pageTitle: 'Suite presentation',
      backToCover: 'Menu',
      backHome: 'Menu',
      tagline: 'A suite of applications to learn at your own pace.',
      lead1: 'Apptonomia is a ',
      leadStrong: 'suite of seven web applications',
      lead2: ' built so people who need support can learn on their own, without pressure and with respect for their privacy.',
      navOrigin: 'The origin',
      navPrinciples: 'The principles',
      navTech: 'How it is built',
      navLudia: 'Ludia: adapted games',
      navCollaborate: 'How to help',
      originTitle: 'The origin',
      originP1a: 'Apptonomia comes from a question that comes up at the end of every support session: ',
      originP1em: 'what happens between one session and the next?',
      originP2: 'A person who needs support practices with the professional who supports them at the clinic, but afterwards they are on their own at home, at school, or in their free time. We wanted a set of tools that respected that autonomy, gave families peace of mind, and served that professional as a complement between sessions, not a replacement.',
      originP3: 'This suite is the result: seven independent applications (Calculia, Memofun, Okeymoney, Routime, Sinonimia, Teclatlon and Ludia), all in Plain Language, all accessible, all designed so the person using them can go at their own pace.',
      principlesTitle: 'The principles we won’t compromise on',
      principlesIntro: 'These ideas are written into the code first and the text second. If a decision breaks them, that decision is wrong.',
      principleAutonomyTitle: '🤲 Real autonomy',
      principleAutonomyText: 'The person using the app can use it without a professional beside them. If it needs constant help, something has not been solved well.',
      principleNoPressureTitle: '🚫 No pressure',
      principleNoPressureText: 'No timers, no "game over", no negative scores. Mistakes get encouragement, and retrying is unlimited.',
      principlePrivacyTitle: '🔒 Privacy by default',
      principlePrivacyText: 'No sign-up, no cookies, no analytics, no accounts. All progress is saved only on the person’s own device.',
      principleEasyReadTitle: '📖 Plain Language',
      principleEasyReadText: 'Short sentences, one idea per sentence, everyday vocabulary. Zero jargon in the interface the person using the app sees.',
      principleAccessibilityTitle: '♿ Accessibility for everyone',
      principleAccessibilityText: 'Large buttons, high contrast, audio only when gamification or the activity design requires it, full keyboard navigation, and respect for the system’s reduced-motion setting.',
      principleSoberTechTitle: '🧱 Sober technology',
      principleSoberTechText: 'HTML, CSS and JavaScript, no frameworks. Works offline and can be installed as an app. Open source, in a public repository.',
      techTitle: 'How it is built',
      techIntro1: 'Apptonomia is a ',
      techIntroStrong: 'suite of installable web apps (PWA)',
      techIntro2: ' made up of more than 250 static HTML pages across all apps.',
      techItem1Label: 'No server of its own',
      techItem1Text: 'each app is a set of files served by static hosting. No backend, no databases, no API of its own.',
      techItem2Label: 'Works offline',
      techItem2Text: 'once installed, they open even without an internet connection thanks to each app’s service worker and local cache.',
      techItem3Label: 'Persistence only in',
      techItem3Text: 'progress (stars, completed levels, preferences) lives in the device’s browser. It is never sent anywhere.',
      techItem4Label: 'No frameworks, no build step',
      techItem4Text1: 'classic JavaScript compatible with older browsers and with the',
      techItem4Text2: ' protocol. Built so a junior developer can read and modify an activity without surprises.',
      techItem5Label: 'Open source (GNU AGPL v3.0 license)',
      techItem5Text: 'anyone can read it, audit it and suggest improvements. Product decisions are written down in each repository, not in closed-door presentations.',
      techItem6Label: 'Internationalized from day one',
      techItem6Text: 'every piece of text lives in a file per language. Today the suite is available in Spanish (Spain) and English.',
      techItem7Label: 'External dependencies: none',
      techItem7Text: ', except for downloading the Atkinson Hyperlegible and Nunito typefaces (chosen for their high legibility).',
      ludiaTitle: 'Ludia: step-by-step adapted games',
      ludiaIntro: 'Ludia is the suite’s games catalogue: eight games with visual rules, exercises and matches, so each person can progress at their own pace. It follows the same principles as the rest (autonomy, no pressure, cognitive accessibility) and adds two specific blocks: what the games bring, and the adaptation strategies that make them playable for everyone.',
      ludiaBenefitsTitle: '🧠 Key benefits',
      ludiaBenefit1: '<strong>Cognitive development:</strong> it improves memory, attention, logical reasoning and problem-solving skills.',
      ludiaBenefit2: '<strong>Autonomy and self-esteem:</strong> it offers a space for leisure and personal growth where each player advances at their own potential.',
      ludiaAdaptationsTitle: '♿ Adaptation strategies',
      ludiaAdaptation1: '<strong>Visual supports:</strong> boards with high-contrast colours, more intuitive pieces, or graphic schemes that explain how each piece moves.',
      ludiaAdaptation2: '<strong>Rule simplification:</strong> start by reducing the number of pieces or the more complex rules to introduce the game step by step.',
      authorshipP1a: 'Apptonomia and the seven applications of the suite are an initiative by ',
      authorshipP1b: ', an independent studio working on open projects with social and educational impact.',
      authorshipP2: 'The applications are built with the involvement of the people who use them, families, support professionals and teachers, who test every change and review the content before it reaches production.',
      authorshipP3: 'The code, the text and the decisions are published openly so anyone or any team can audit them, learn from them, and adapt them to other contexts.',
      collaborateTitle: 'How to help',
      collaborateIntro: 'Apptonomia is an open project. There are ways to help that do not require coding:',
      collaborateItem1Label: 'Try it and share feedback',
      collaborateItem1Text: 'families, professionals and the people who use the apps and report what works and what does not are the key piece of the project. Plain Language mistakes, unfriendly tone and activities that are hard to follow only surface through actual use.',
      collaborateItem2Label: 'Suggest activities or content',
      collaborateItem2Text: 'if a skill is not covered, or is covered in a way that could be improved, new content can be proposed. A professional validates the description before it becomes code.',
      collaborateItem3Label: 'Review content',
      collaborateItem3Text: 'translations, culturally appropriate examples, accessible explanations. The interface the person using the apps sees is in Plain Language, and outside eyes help a lot.',
      collaborateItem4Label: 'Contribute code',
      collaborateItem4Text: 'the suite’s repositories are all public. Both small changes (an icon, a translation, a style fix) and large ones (new activities, accessibility, support for more languages) are welcome as long as they respect the project’s principles.',
      collaborateItem5Label: 'Spread the word',
      collaborateItem5Text: 'tell people it exists. Many families, professionals and centers do not know tools like this exist until someone shows it to them.',
      collaborateOutro1: 'All the documentation needed to get started is in the',
      collaborateOutro3: 'and',
      collaborateOutro4: 'files of each repository.',
      footerPortal: 'Back to the portal'
    }
  }, 'en');
}
