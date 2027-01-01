/* The projects on the site, in order. To add one, copy a whole { ... } block and change the words.
   screens: films on the big curved screens (a video, and a picture to show while it loads).
   phones:  tall pictures side by side on the curved wall, four at most. Leave it out if there are none. */
window.PROJECTS = [
  {
    title: "ExpenseFlow",
    line: "Personal finance for Android that never goes online.",
    facts: ["Works fully offline", "Encrypted on the phone", "17 kinds of report"],
    screens: [
      { video: "assets/money.mp4", poster: "assets/money.webp", title: "One answer first", text: "The opening screen shows what you have, what you own and what you owe." },
      { video: "assets/flow.mp4", poster: "assets/flow.webp", title: "Follow every rupee", text: "Money flow draws where income came from and where it went." },
      { video: "assets/private.mp4", poster: "assets/private.webp", title: "Private by design", text: "No account, no ads and no internet permission. Records stay on the phone." },
    ],
    phones: [
      { src: "assets/app-home.webp", alt: "ExpenseFlow home screen with the total balance, in dark mode" },
      { src: "assets/app-moneyflow.webp", alt: "Money flow chart from salary to each kind of spending" },
      { src: "assets/app-calendar.webp", alt: "Spending calendar with the costly days in stronger colour" },
      { src: "assets/app-budgets.webp", alt: "Budgets with the amount that is safe to spend each day" },
    ],
    phonesText: { title: "Built for daily use", text: "I wrote the specification, built it with AI-assisted development and tested every version on a phone. All figures shown are samples." },
  },
];
