/* The guide (#/guide): how to use the app, with pictures taken from the app itself.
 * The pictures and the place of their dots come from tools/guide_shots.mjs. */
import { store } from '../store.js';
import { t, addStrings, getLang, setLang } from '../i18n.js';
import { html, raw, on, icon } from '../ui.js';
import { APP_NAME } from '../appinfo.js';
import { SHOTS } from '../guideshots.js';

addStrings({
  fr: { 'gd.title': 'Comment utiliser l’app', 'gd.toc': 'Sommaire', 'gd.lang': 'Langue', 'gd.open': 'Ouvrir mes matchs', 'gd.team': 'Créer mon équipe' },
  en: { 'gd.title': 'How to use the app', 'gd.toc': 'Contents', 'gd.lang': 'Language', 'gd.open': 'Open my matches', 'gd.team': 'Create my team' },
});

/* Blocks: p (text) · h (subtitle) · steps (numbered list) · shot (picture, one text per dot) ·
 * taps (three close-ups) · table (rows of two cells) · tip · warn · faq ([question, answer]).
 * Both languages must have the same sections and blocks: tests/guide.test.mjs checks it. */
export const GUIDE = {
  fr: [
    {
      id: 'start', ico: 'play', nav: 'En bref', title: 'En bref',
      lead: `${APP_NAME} remplace la feuille papier : vous touchez l’écran pendant le match, les statistiques se font toutes seules.`,
      blocks: [
        { steps: [
          '<b>Créez votre équipe</b> dans « Équipe » : un numéro, un prénom, un poste.',
          '<b>Touchez « Nouveau match »</b>, dites qui est là et placez les six de départ.',
          '<b>À chaque échange, deux touches</b> : la joueuse, puis ce qu’elle a fait. Le score et la rotation suivent.',
          '<b>Lisez les statistiques</b> à tout moment : par set, par match, par saison, et en PDF.',
        ] },
        { tip: 'Pour essayer sans rien risquer : Réglages → « Charger la démo ». Vous aurez une équipe et trois matchs fictifs, à supprimer quand vous voulez.' },
      ],
    },
    {
      id: 'install', ico: 'import', nav: 'Installer', title: 'Installer l’app sur l’iPad',
      lead: 'À faire une seule fois, avec du réseau. Ensuite l’app fonctionne partout, même dans une salle en sous-sol.',
      blocks: [
        { steps: [
          'Ouvrez l’adresse de l’app dans <b>Safari</b>.',
          'Touchez le bouton <b>Partager</b> (le carré avec une flèche vers le haut), puis <b>« Sur l’écran d’accueil »</b>.',
          'Ouvrez l’app <b>depuis sa nouvelle icône</b> et attendez le message « elle fonctionne sans réseau ✓ ».',
        ] },
        { warn: 'L’app installée et Safari gardent chacun <b>leurs propres données</b>. Travaillez toujours depuis l’icône. Si vous avez déjà saisi des choses dans Safari : « Données » → « Tout exporter », puis « Importer un fichier » dans l’app installée.' },
      ],
    },
    {
      id: 'team', ico: 'users', nav: 'L’équipe', title: 'Créer l’équipe',
      lead: 'L’onglet « Équipe » contient l’effectif complet : toutes vos joueuses, même celles qui ne viennent pas à chaque match.',
      blocks: [
        { shot: 'team', alt: 'L’écran Équipe', pins: [
          'Le numéro, le prénom et le poste. Tout s’enregistre au fur et à mesure.',
          'Ajouter une joueuse. Si vous avez une autre équipe, « Ajouter depuis une autre équipe » reprend la même joueuse : ses statistiques U18 et U20 pourront s’additionner.',
          'Retirer une joueuse. Si elle a déjà joué, elle n’est pas effacée : elle passe dans les anciennes.',
          'Les anciennes joueuses. Leurs statistiques restent ; « Réactiver » les fait revenir.',
          'Envoyer l’effectif à l’autre coach.',
        ] },
        { tip: 'Plusieurs équipes ? Le menu en haut de l’écran permet de passer de l’une à l’autre et d’en créer une nouvelle.' },
      ],
    },
    {
      id: 'prepare', ico: 'list', nav: 'Avant le match', title: 'Préparer un match',
      lead: '« Matchs » → « Nouveau match » : l’adversaire, la date, le lieu. Puis deux écrans.',
      blocks: [
        { h: 'Qui est là ?' },
        { shot: 'roster', alt: 'Le choix des joueuses du match', pins: [
          'Touchez les joueuses absentes : elles sont barrées, mais restent dans l’équipe.',
          'Le nombre de présentes.',
          'Validez. Une joueuse en retard pourra être ajoutée pendant le match.',
        ] },
        { h: 'La composition de départ' },
        { shot: 'lineup', alt: 'La composition de départ', pins: [
          'La position I : c’est elle qui sert en premier. Touchez les joueuses dans l’ordre du service, elles se placent toutes seules.',
          'Les libéros, deux au maximum.',
          'Les joueuses présentes. Le chiffre romain montre où chacune est placée.',
          'Corriger la liste des présentes.',
          'Votre côté du terrain et l’équipe qui sert en premier.',
          'Commencer le set, une fois les six joueuses placées.',
        ] },
        { tip: 'Pas le temps ? « Continuer sans composition » : tout marche, sauf la rotation et la serveuse automatiques. Au set suivant, l’app propose la même composition.' },
      ],
    },
    {
      id: 'live', ico: 'ball', nav: 'Pendant le match', title: 'Suivre le match',
      lead: 'Tout est sur un écran. L’app connaît le score, la rotation et la serveuse : vous notez seulement ce qui termine l’échange.',
      blocks: [
        { taps: [
          { shot: 'tap1', title: 'La joueuse', text: 'Touchez celle qui a joué le ballon.' },
          { shot: 'tap2', title: 'L’action', text: 'Le point est compté aussitôt.' },
          { shot: 'tap3', title: 'L’endroit, si vous voulez', text: 'Touchez le terrain là où le ballon est tombé, ou passez à la suite.' },
        ] },
        { p: 'L’ordre inverse marche aussi : l’action, puis la joueuse. Pour un ace ou une faute de service, une seule touche suffit, car l’app sait qui sert.' },
        { shot: 'live', alt: 'L’écran de suivi du match', pins: [
          'Vos six joueuses, à leur position. Le ballon marque la serveuse ; +1 −1 : ce qu’elles ont fait dans ce set.',
          'Vos actions. En vert, un point pour vous ; en rouge, une faute.',
          'Celles de l’adversaire. Après une attaque adverse, touchez votre joueuse si vous voulez noter sur qui elle est tombée.',
          'Ce que l’app attend : la question en cours, ou qui sert.',
          'Le score. + et − corrigent un point oublié, sans toucher aux statistiques. « TM » : les temps morts.',
          'Un changement : qui sort, qui entre. Un petit repère rappelle qui elle remplace.',
          'Les derniers points. Touchez-en un pour le corriger.',
          'Annuler la dernière action.',
        ] },
        { h: 'Quel bouton toucher ?' },
        { table: [
          ['Notre service, notre attaque, notre feinte ou notre bloc marque', '<i class="good">Points</i> chez nous : Ace, Attaque, Feinte, Bloc'],
          ['Notre service ou notre attaque part dehors ou dans le filet', '<i class="bad">Fautes</i> chez nous : Service, Attaque'],
          ['Leur service marque sur notre réception', '<i class="bad">Réception</i> chez nous, ou <i class="bad">Ace</i> chez eux : c’est le même point'],
          ['Filet touché, double, faute de position…', '<i class="bad">Faute directe</i>, du côté de l’équipe en faute'],
          ['Leur attaque ou leur feinte tombe chez nous', '<i class="bad">Leurs points</i> : Attaque, Feinte'],
          ['Notre attaque est contrée', '<i class="bad">Leurs points</i> : Bloc, puis notre attaquante'],
          ['L’adversaire se trompe', '<i class="good">Leurs fautes</i> : Service, Attaque, Faute directe'],
          ['On ne sait pas qui', '« Équipe / ? » à la place de la joueuse'],
          ['Le ballon reste en jeu', '<i>En jeu · sans point</i> : facultatif, pour des statistiques plus fines'],
        ] },
        { h: 'Fin du set' },
        { p: 'À 25 points avec deux d’écart (15 au set décisif), un bandeau propose « Valider le set ». Set arrêté ou suivi en partie ? Touchez <b>« Set 1 »</b> en haut à gauche et entrez le score du tableau.' },
        { tip: 'Le menu <b>•••</b> en haut à droite sert à corriger la rotation ou le service, changer de côté, ajouter une joueuse arrivée en retard ou terminer le match.' },
      ],
    },
    {
      id: 'stats', ico: 'chart', nav: 'Statistiques', title: 'Lire un match',
      lead: '« Matchs » → « Voir les stats ». Aussi pendant le match, avec le bouton graphique en haut à droite.',
      blocks: [
        { shot: 'stats', alt: 'Les statistiques d’un match', pins: [
          'Tout le match, ou un seul set.',
          'Cinq vues : le résumé, les joueuses, le terrain, le déroulement point par point et les rotations.',
          'Le rapport PDF, à imprimer ou à envoyer.',
          'Exporter le match pour l’autre coach.',
          'Modifier l’adversaire, la date ou la saison, corriger les scores, rouvrir le match.',
        ] },
        { shot: 'court', alt: 'L’onglet Terrain', caption: 'L’onglet « Terrain » montre où les ballons sont tombés : par équipe, par action ou pour une seule joueuse.' },
        { h: 'Deux chiffres à connaître' },
        { table: [
          ['+/−', 'Les points de la joueuse, moins ses fautes, moins les points marqués sur elle (réception, défense, attaques contrées).'],
          ['Efficacité en attaque', 'Attaques et feintes gagnantes, moins les fautes et les attaques contrées, le tout divisé par toutes celles que vous avez notées. 0 % : autant de points gagnés que perdus.'],
        ] },
      ],
    },
    {
      id: 'season', ico: 'trend', nav: 'Saisons', title: 'Suivre la saison',
      lead: 'Chaque match rejoint tout seul la saison de sa date, du 1er juillet au 30 juin.',
      blocks: [
        { shot: 'season', alt: 'L’écran Saison', pins: [
          'La saison à regarder, ou « Toutes les saisons » pour le total. Une nouvelle saison s’y ajoute à son premier match.',
          'Les chiffres de l’équipe, ramenés à un set pour comparer ce qui est comparable.',
          'La comparaison d’une saison à l’autre. Touchez une ligne pour ouvrir la saison.',
        ] },
        { h: 'L’évolution, match par match' },
        { shot: 'graphs', alt: 'Les graphiques de la saison', pins: [
          'Le match choisi. Touchez une colonne pour en choisir un autre.',
          'Le chiffre de la saison pour chaque type de faute, ici les fautes directes.',
          'Une colonne par match, avec son nombre. Le match choisi est en couleur vive dans tous les graphiques.',
          'La ligne pointillée : la moyenne. Une colonne de fautes plus basse que la ligne, c’est mieux que d’habitude.',
          'Par set, pour comparer des matchs de longueur différente ; ou le total.',
        ] },
        { p: 'Plus bas, le tableau des joueuses : touchez un titre de colonne pour trier, et une joueuse pour voir sa progression match par match, dans toutes ses équipes et toutes ses saisons.' },
        { tip: 'Un match de juillet compte encore pour la saison passée ? Ouvrez le match → <b>•••</b> → « Modifier les infos du match » → « Saison ».' },
      ],
    },
    {
      id: 'share', ico: 'share', nav: 'À deux coachs', title: 'Partager avec l’autre coach',
      lead: 'Un match manqué ? L’autre coach le suit sur sa tablette et vous l’envoie. Rien ne passe par Internet, sauf si vous l’envoyez ainsi.',
      blocks: [
        { steps: [
          '<b>Avant la saison</b>, l’un crée l’équipe et l’envoie : « Équipe » → « Partager ». L’autre l’importe. Les joueuses sont alors les mêmes sur les deux tablettes.',
          '<b>Après un match</b>, ouvrez-le et touchez « Exporter » : AirDrop, WhatsApp, e-mail…',
          '<b>L’autre coach</b> enregistre le fichier dans « Fichiers », puis « Matchs » → « Importer ».',
        ] },
        { h: 'Si l’équipe a été créée deux fois' },
        { p: 'L’app demande une fois à laquelle de vos équipes elle correspond, et qui est qui. Elle s’en souvient ensuite.' },
        { shot: 'share', alt: 'La question : une de vos équipes ?', pins: [
          'Votre équipe, déjà proposée si les joueuses se ressemblent. Sinon : « Non, c’est une autre équipe ».',
          'À gauche, la joueuse du fichier ; à droite, la vôtre.',
          'En jaune, à vérifier : même numéro, mais un autre nom.',
          'Validez. Le match rejoint votre équipe et vos statistiques.',
        ] },
        { tip: 'Deux équipes en double sur votre tablette ? « Équipe » → <b>•••</b> → « Fusionner avec une autre équipe… ».' },
      ],
    },
    {
      id: 'backup', ico: 'data', nav: 'Sauvegarde', title: 'Garder ses données',
      lead: 'Tout est enregistré sur la tablette, à chaque touche. Il n’y a ni compte ni copie en ligne : la sauvegarde, c’est vous.',
      blocks: [
        { shot: 'data', alt: 'L’écran Données', pins: [
          'N’afficher qu’une équipe ou qu’une saison, puis « Tout sélectionner » pour l’exporter d’un coup.',
          'Exporter un seul match.',
          'Exporter l’effectif d’une équipe.',
          '« Tout exporter » : un fichier avec toutes les équipes et tous les matchs. À ranger dans iCloud Drive, par exemple une fois par mois.',
        ] },
        { warn: 'Supprimer l’icône de l’écran d’accueil <b>efface aussi les données</b>. Faites d’abord une sauvegarde complète. Sur une nouvelle tablette, « Importer un fichier » remet tout en place.' },
        { p: 'Sur un ordinateur, avec Chrome ou Edge, vous pouvez choisir un dossier : l’app y garde une copie à jour toute seule.' },
      ],
    },
    {
      id: 'faq', ico: 'info', nav: 'Questions', title: 'Questions fréquentes',
      blocks: [
        { faq: [
          ['Je me suis trompé de bouton.', '« Annuler » si c’est la dernière action. Sinon, touchez le point dans la liste du bas : vous pouvez changer la joueuse, l’action ou l’endroit, ou le supprimer.'],
          ['Le score ne correspond plus au tableau.', 'Touchez + ou − à côté du score. Le point compte dans le score, pas dans les statistiques.'],
          ['Je n’ai pas pu suivre un set.', 'À l’écran de composition : « Set non suivi : saisir seulement le score… ». Les statistiques ne comptent que les sets suivis.'],
          ['Je dois quitter en plein match.', 'Tout est déjà enregistré. Le match reste dans « Matchs » avec le bouton « Reprendre ».'],
          ['Une joueuse arrive en retard.', 'Menu <b>•••</b> pendant le match → « Joueuses du match… ». Elle apparaît sur le banc.'],
          ['Une joueuse quitte l’équipe.', '« Équipe » → la corbeille à côté de son nom. Ses statistiques restent, et elle n’est plus proposée pour les nouveaux matchs.'],
          ['Une nouvelle version est annoncée.', 'Touchez « Mettre à jour » avec du réseau. Vos données ne bougent pas. L’app n’en parle jamais pendant que vous suivez un match.'],
          ['Je veux l’app en anglais.', '« Réglages » → la langue, ou FR / EN en haut de ce mode d’emploi.'],
          ['Où retrouver ce mode d’emploi ?', 'Touchez le logo du club, puis « Comment utiliser l’app ». Il est aussi dans « Réglages » → « À propos », et il se lit sans réseau.'],
        ] },
      ],
    },
  ],
  en: [
    {
      id: 'start', ico: 'play', nav: 'In short', title: 'In short',
      lead: `${APP_NAME} replaces the paper sheet: you tap the screen during the match, and the statistics take care of themselves.`,
      blocks: [
        { steps: [
          '<b>Create your team</b> under “Team”: a number, a first name, a position.',
          '<b>Tap “New match”</b>, say who is here and place the starting six.',
          '<b>Two taps per rally</b>: the player, then what she did. Score and rotation follow.',
          '<b>Read the statistics</b> at any time: per set, per match, per season, and as a PDF.',
        ] },
        { tip: 'To try it without any risk: Settings → “Load the demo”. You get a made-up team and three matches, to delete whenever you like.' },
      ],
    },
    {
      id: 'install', ico: 'import', nav: 'Install', title: 'Install the app on the iPad',
      lead: 'Only once, with a network. After that the app works everywhere, even in an underground gym.',
      blocks: [
        { steps: [
          'Open the app’s address in <b>Safari</b>.',
          'Tap the <b>Share</b> button (the square with an arrow pointing up), then <b>“Add to Home Screen”</b>.',
          'Open the app <b>from its new icon</b> and wait for the message saying that it works without a network ✓.',
        ] },
        { warn: 'The installed app and Safari each keep <b>their own data</b>. Always work from the icon. If you have already entered things in Safari: “Data” → “Export everything”, then “Import a file” in the installed app.' },
      ],
    },
    {
      id: 'team', ico: 'users', nav: 'The team', title: 'Create the team',
      lead: 'The “Team” tab holds the full pool: all your players, including those who do not come to every match.',
      blocks: [
        { shot: 'team', alt: 'The Team screen', pins: [
          'Number, first name and position. Everything is saved as you type.',
          'Add a player. If you have another team, “Add from another team” reuses the same player: her U18 and U20 statistics can then be added up.',
          'Remove a player. If she has already played she is not erased: she moves to the former players.',
          'The former players. Their statistics stay; “Bring back” returns them to the pool.',
          'Send the team to the other coach.',
        ] },
        { tip: 'Several teams? The menu at the top of the screen switches from one to another and creates new ones.' },
      ],
    },
    {
      id: 'prepare', ico: 'list', nav: 'Before the match', title: 'Prepare a match',
      lead: '“Matches” → “New match”: opponent, date, venue. Then two screens.',
      blocks: [
        { h: 'Who is here?' },
        { shot: 'roster', alt: 'Choosing the players for the match', pins: [
          'Tap the absent players: they are crossed out, but stay in the team.',
          'How many are present.',
          'Confirm. A player who arrives late can be added during the match.',
        ] },
        { h: 'The starting lineup' },
        { shot: 'lineup', alt: 'The starting lineup', pins: [
          'Position I: she serves first. Tap the players in service order and they take their places.',
          'The liberos, two at most.',
          'The players who are here. The Roman numeral shows where each one stands.',
          'Correct the list of players present.',
          'Your side of the court and the team that serves first.',
          'Start the set, once the six players are placed.',
        ] },
        { tip: 'No time? “Continue without a lineup”: everything works except the automatic rotation and server. For the next set, the app suggests the same lineup.' },
      ],
    },
    {
      id: 'live', ico: 'ball', nav: 'During the match', title: 'Track the match',
      lead: 'Everything is on one screen. The app knows the score, the rotation and the server: you only record what ends the rally.',
      blocks: [
        { taps: [
          { shot: 'tap1', title: 'The player', text: 'Tap the one who played the ball.' },
          { shot: 'tap2', title: 'The action', text: 'The point is counted at once.' },
          { shot: 'tap3', title: 'The spot, if you like', text: 'Tap the court where the ball landed, or simply carry on.' },
        ] },
        { p: 'The other way round works too: the action, then the player. For an ace or a serve fault one tap is enough, because the app knows who serves.' },
        { shot: 'live', alt: 'The tracking screen', pins: [
          'Your six players, in position. The ball marks the server; +1 −1: what they have done in this set.',
          'Your actions. Green is a point for you, red is a fault.',
          'The opponent’s. After one of their attacks, tap your player if you want to note who it landed on.',
          'What the app is waiting for: the current question, or who serves.',
          'The score. + and − fix a missed point without touching the statistics. “TO”: the time-outs.',
          'A substitution: who goes out, who comes in. A small mark recalls whom she replaces.',
          'The latest points. Tap one to correct it.',
          'Undo the last action.',
        ] },
        { h: 'Which button?' },
        { table: [
          ['Our serve, attack, tip or block scores', '<i class="good">Points</i> on our side: Ace, Attack, Tip, Block'],
          ['Our serve or attack goes out or into the net', '<i class="bad">Faults</i> on our side: Serve, Attack'],
          ['Their serve scores on our reception', '<i class="bad">Reception</i> on our side, or <i class="bad">Ace</i> on theirs: it is the same point'],
          ['Net touch, double contact, position fault…', '<i class="bad">Direct fault</i>, on the side of the team at fault'],
          ['Their attack or tip lands on our side', '<i class="bad">Their points</i>: Attack, Tip'],
          ['Our attack is blocked', '<i class="bad">Their points</i>: Block, then our attacker'],
          ['The opponent makes a mistake', '<i class="good">Their faults</i>: Serve, Attack, Direct fault'],
          ['You do not know who', '“Team / ?” instead of the player'],
          ['The ball stays in play', '<i>In play · no point</i>: optional, for finer statistics'],
        ] },
        { h: 'End of the set' },
        { p: 'At 25 points with two clear (15 in the deciding set), a banner offers “Confirm set”. Set stopped or only partly tracked? Tap <b>“Set 1”</b> at the top left and enter the score on the scoreboard.' },
        { tip: 'The <b>•••</b> menu at the top right corrects the rotation or the serve, switches sides, adds a player who arrived late or ends the match.' },
      ],
    },
    {
      id: 'stats', ico: 'chart', nav: 'Statistics', title: 'Read a match',
      lead: '“Matches” → “View stats”. Also during the match, with the chart button at the top right.',
      blocks: [
        { shot: 'stats', alt: 'The statistics of a match', pins: [
          'The whole match, or a single set.',
          'Five views: summary, players, court, point-by-point flow and rotations.',
          'The PDF report, to print or send.',
          'Export the match for the other coach.',
          'Change the opponent, date or season, correct the scores, reopen the match.',
        ] },
        { shot: 'court', alt: 'The Court tab', caption: 'The “Court” tab shows where the balls landed: per team, per action or for one player.' },
        { h: 'Two figures worth knowing' },
        { table: [
          ['+/−', 'The player’s points, minus her faults, minus the points scored on her (reception, defence, blocked attacks).'],
          ['Attack efficiency', 'Winning attacks and tips, minus faults and blocked attacks, divided by all the ones you recorded. 0%: as many points won as lost.'],
        ] },
      ],
    },
    {
      id: 'season', ico: 'trend', nav: 'Seasons', title: 'Follow the season',
      lead: 'Each match joins the season of its date by itself, from 1 July to 30 June.',
      blocks: [
        { shot: 'season', alt: 'The Season screen', pins: [
          'The season to look at, or “All seasons” for the total. A new season joins the list with its first match.',
          'The team’s figures, brought down to one set so that they can be compared.',
          'One season against another. Tap a line to open that season.',
        ] },
        { h: 'Match by match' },
        { shot: 'graphs', alt: 'The graphs of the season', pins: [
          'The chosen match. Tap a column to choose another one.',
          'The figure of the season for each type of fault, here the direct faults.',
          'One column per match, with its number. The chosen match has a strong colour in every graph.',
          'The dotted line: the average. A column of faults lower than the line is better than usual.',
          'Per set, to compare matches of different lengths; or the total.',
        ] },
        { p: 'Further down, the table of players: tap a column title to sort, and a player to see her progress match by match, in all her teams and all her seasons.' },
        { tip: 'A match in July still belongs to last season? Open the match → <b>•••</b> → “Edit match info” → “Season”.' },
      ],
    },
    {
      id: 'share', ico: 'share', nav: 'Two coaches', title: 'Share with the other coach',
      lead: 'Missed a match? The other coach tracks it on their tablet and sends it to you. Nothing goes through the Internet unless you send it that way.',
      blocks: [
        { steps: [
          '<b>Before the season</b>, one of you creates the team and sends it: “Team” → “Share”. The other imports it. The players are then the same on both tablets.',
          '<b>After a match</b>, open it and tap “Export”: AirDrop, WhatsApp, e-mail…',
          '<b>The other coach</b> saves the file in “Files”, then “Matches” → “Import”.',
        ] },
        { h: 'If the team was created twice' },
        { p: 'The app asks once which of your teams it is, and who is who. After that it remembers.' },
        { shot: 'share', alt: 'The question: one of your teams?', pins: [
          'Your team, already suggested when the players look alike. Otherwise: “No, it is another team”.',
          'On the left, the player in the file; on the right, yours.',
          'In yellow, to check: same number, but another name.',
          'Confirm. The match joins your team and your statistics.',
        ] },
        { tip: 'The same team twice on your tablet? “Team” → <b>•••</b> → “Merge with another team…”.' },
      ],
    },
    {
      id: 'backup', ico: 'data', nav: 'Backup', title: 'Keep your data safe',
      lead: 'Everything is saved on the tablet at every tap. There is no account and no online copy: the backup is up to you.',
      blocks: [
        { shot: 'data', alt: 'The Data screen', pins: [
          'Show a single team or season, then “Select all” to export it in one go.',
          'Export a single match.',
          'Export the players of a team.',
          '“Export everything”: one file with every team and every match. Keep it in iCloud Drive, once a month for instance.',
        ] },
        { warn: 'Deleting the icon from the home screen <b>also erases the data</b>. Make a full backup first. On a new tablet, “Import a file” puts everything back.' },
        { p: 'On a computer, with Chrome or Edge, you can choose a folder: the app keeps an up-to-date copy there by itself.' },
      ],
    },
    {
      id: 'faq', ico: 'info', nav: 'Questions', title: 'Frequent questions',
      blocks: [
        { faq: [
          ['I tapped the wrong button.', '“Undo” if it was the last action. Otherwise tap the point in the list at the bottom: you can change the player, the action or the spot, or delete it.'],
          ['The score no longer matches the scoreboard.', 'Tap + or − next to the score. The point counts in the score, not in the statistics.'],
          ['I could not track a set.', 'On the lineup screen: “Set not tracked: enter the score only…”. The statistics only count the sets you tracked.'],
          ['I have to leave in the middle of a match.', 'Everything is already saved. The match stays under “Matches” with the “Resume” button.'],
          ['A player arrives late.', '<b>•••</b> menu during the match → “Players for this match…”. She appears on the bench.'],
          ['A player leaves the team.', '“Team” → the bin next to her name. Her statistics stay, and she is no longer offered for new matches.'],
          ['A new version is announced.', 'Tap “Update” while you have a network. Your data does not move. The app never mentions it while you are tracking a match.'],
          ['I want the app in French.', '“Settings” → the language, or FR / EN at the top of this guide.'],
          ['Where do I find this guide again?', 'Tap the club logo, then “How to use the app”. It is also under “Settings” → “About”, and it can be read without a network.'],
        ] },
      ],
    },
  ],
};

/* ───────────── rendering ───────────── */

/** Picture of the app with its numbered dots and, below, what each dot means. */
function shot(lang, { shot: name, alt = '', pins = [], caption = '' }) {
  const s = SHOTS[lang][name];
  return html`<figure class="gd-shot ${s.w < 1400 ? 'gd-shot-sheet' : ''}">
    <div class="gd-pic"><img src="img/guide/${lang}-${name}.webp" alt="${alt}" width="${s.w}" height="${s.h}" loading="lazy" decoding="async">
      ${pins.map((_, i) => html`<i class="gd-dot" style="left:${s.pins[i][0]}%;top:${s.pins[i][1]}%" aria-hidden="true">${i + 1}</i>`)}</div>
    ${caption ? html`<figcaption>${raw(caption)}</figcaption>` : ''}
    ${pins.length ? html`<ol class="gd-pins">${pins.map((x) => html`<li><span>${raw(x)}</span></li>`)}</ol>` : ''}
  </figure>`;
}

function taps(lang, list) {
  return html`<div class="gd-taps">${list.map((x, i) => {
    const s = SHOTS[lang][x.shot];
    return html`<div class="gd-tap"><div class="gd-pic"><img src="img/guide/${lang}-${x.shot}.webp" alt="" width="${s.w}" height="${s.h}" loading="lazy" decoding="async">
        <i class="gd-touch" style="left:${s.pins[0][0]}%;top:${s.pins[0][1]}%" aria-hidden="true"></i></div>
      <p><b class="gd-n">${i + 1}</b><span><strong>${x.title}</strong>${x.text}</span></p></div>`;
  })}</div>`;
}

const note = (cls, ico, text) => html`<div class="gd-note ${cls}">${icon(ico, 22)}<p>${raw(text)}</p></div>`;

function block(lang, b) {
  if (b.p) return html`<p class="gd-p">${raw(b.p)}</p>`;
  if (b.h) return html`<h3>${b.h}</h3>`;
  if (b.steps) return html`<ol class="gd-steps">${b.steps.map((x) => html`<li><span>${raw(x)}</span></li>`)}</ol>`;
  if (b.shot) return shot(lang, b);
  if (b.taps) return taps(lang, b.taps);
  if (b.table) return html`<dl class="gd-table">${b.table.map(([k, v]) => html`<div><dt>${k}</dt><dd>${raw(v)}</dd></div>`)}</dl>`;
  if (b.tip) return note('gd-tip', 'star', b.tip);
  if (b.warn) return note('gd-warn', 'alert', b.warn);
  if (b.faq) return html`<div class="gd-faq">${b.faq.map(([q, a]) => html`<details><summary>${icon('forward', 18)}<span>${q}</span></summary><p>${raw(a)}</p></details>`)}</div>`;
  return '';
}

/** The whole text of the guide in one language. */
export const renderGuide = (lang) => GUIDE[lang].map(
  (s, i) => html`<section class="gd-sec" id="gd-${s.id}" data-sec="${s.id}">
    <h2><span class="gd-sec-ico">${icon(s.ico, 22)}</span>${s.title}</h2>
    ${s.lead ? html`<p class="gd-lead">${s.lead}</p>` : ''}
    ${s.blocks.map((b) => block(lang, b))}
  </section>`
);

export function mount(root, ctx) {
  let current = GUIDE.fr[0].id;
  let main = null;

  function render() {
    const lang = getLang() === 'en' ? 'en' : 'fr';
    const hasData = store.teams.length > 0 || store.matches.length > 0;
    root.innerHTML = html`<div class="gd">
      <header class="gd-head">
        <button class="icon-btn" type="button" data-act="back" aria-label="${t('common.back')}">${icon('back', 26)}</button>
        <h1 class="grow">${t('gd.title')}</h1>
        <div class="seg seg-sm" role="group" aria-label="${t('gd.lang')}">
          <button type="button" class="${lang === 'fr' ? 'active' : ''}" data-lang="fr">FR</button>
          <button type="button" class="${lang === 'en' ? 'active' : ''}" data-lang="en">EN</button>
        </div>
      </header>
      <nav class="gd-nav" aria-label="${t('gd.toc')}">
        ${GUIDE[lang].map((s) => html`<button type="button" data-go="${s.id}" class="${s.id === current ? 'on' : ''}">${icon(s.ico, 20)}<span>${s.nav}</span></button>`)}
      </nav>
      <main class="gd-main" tabindex="-1"><div class="gd-in">
        ${renderGuide(lang)}
        <div class="gd-end">
          ${hasData
            ? html`<a class="btn btn-primary btn-lg" href="#/">${icon('list', 20)}${t('gd.open')}</a>`
            : html`<a class="btn btn-primary btn-lg" href="#/team">${icon('users', 20)}${t('gd.team')}</a>`}
        </div>
      </div></main>
    </div>`;
    main = root.querySelector('.gd-main');
    main.addEventListener('scroll', spy, { passive: true });
  }

  const sections = () => [...main.querySelectorAll('.gd-sec')];
  /** Highlights the section being read; the last one once the bottom is reached. */
  function spy() {
    if (heading) return settle(150); // on the way to the section that was tapped
    const line = main.getBoundingClientRect().top + 120;
    const list = sections();
    const end = main.scrollTop + main.clientHeight >= main.scrollHeight - 4;
    const now = end ? list[list.length - 1] : list.filter((s) => s.getBoundingClientRect().top <= line).pop() || list[0];
    if (now.dataset.sec !== current) mark(now.dataset.sec);
  }
  let heading = false;
  let timer = 0;
  function settle(ms) {
    clearTimeout(timer);
    timer = setTimeout(() => {
      heading = false;
      if (main.isConnected) spy();
    }, ms);
  }
  function mark(id) {
    current = id;
    const nav = root.querySelector('.gd-nav');
    for (const b of nav.children) b.classList.toggle('on', b.dataset.go === id);
    const b = nav.querySelector('.on');
    // keep the chip in view when the contents are a horizontal strip
    if (b && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = b.offsetLeft - (nav.clientWidth - b.offsetWidth) / 2;
  }
  function show(id, smooth) {
    const s = main.querySelector(`[data-sec="${id}"]`);
    main.scrollTo({ top: s.offsetTop - 8, behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' });
  }

  const off = on(root, 'click', 'button', async (e, b) => {
    if (b.dataset.go) {
      heading = true;
      settle(400);
      mark(b.dataset.go);
      return show(b.dataset.go, true);
    }
    if (b.dataset.act === 'back') return ctx.from ? history.back() : ctx.navigate('/', { replace: true });
    if (b.dataset.lang && b.dataset.lang !== getLang()) {
      const keep = current;
      clearTimeout(timer);
      heading = false;
      await store.saveSettings({ lang: b.dataset.lang });
      setLang(b.dataset.lang);
      render();
      show(keep, false);
    }
  });
  render();
  return off;
}
