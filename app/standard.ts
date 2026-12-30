// The shared site standard, taken from Connected Group (docs/SITE-STANDARDS.md in connectedgroup-web).
// One switch per part; false brings back what this site had before. Styles: app/standard.css.
export const STANDARD = {
  activeTab: true, // the current tab sits on a soft indigo pill; hover scales 1.1. false = hover and current share a pale background
  navHide: true, // the whole header (logo, nav, button) leaves on scroll down and is back on any scroll up. false = always there
  navFold: true, // from 768px up: past the top the header folds into one round button in the corner, the pages pour out of it. false = navHide there too
  foldMark: 'lines' as 'lines' | 'bars' | 'left' | 'logo', // what the menu button shows: 'lines' = a menu icon of three lines of data, dots running for as long as it is open (as the waves run on Connected Flow); 'bars' = a menu icon of three stripes in the site's dots; 'left' = the left loop of the mark in dots; 'logo' = the whole mark
  fullMenu: true, // the phone menu fills the screen, 22px links. false = the small card
  smallMenu: true, // the phone menu is a small card that drops out under the round button, with the language beside the button and the page still in view, as on Connected Flow and Connected Identity. false = the menu over the whole screen (fullMenu)
  menuIcon: true, // the phone's menu button shows the same moving icon as the desktop's (it plays every 8s) and turns into the X when open. false = three plain lines
  footerSizes: true, // the desktop footer's top row in the shared sizes (name 49px, columns 268 / 55)
  footerSister: true, // the footer of the sister companies, taken from Connected Ventures: sizes, capitals, filled icons, the arrow that flies out every 5s. false = the sizes shared with Connected Group
  footerWord: true, // the big dotted name has the same letter size as Connected Group's, up to 96% of the screen. false = as wide as it
  langSwitch: true, // the button to the same page in the other language: in the header, and at the end of the phone menu
  footerReveal: true, // the page slides up and uncovers the footer waiting underneath
  touchLoop: true, // touch screens: the wordmark's effect plays every 8s; the company names stay still. false = the wordmark never rests
};
