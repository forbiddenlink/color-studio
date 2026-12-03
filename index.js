// PostHog Analytics

// Culori - Modern color manipulation library with OKLCH support
import { clampChroma, converter, formatHex, interpolate, parse } from 'culori'
import posthog from 'posthog-js'
import {
  contrastMatrix,
  gamutInfo,
  generateSemanticTheme,
  keepLockedBands,
  MAX_PALETTE,
  MIN_PALETTE,
  moveItem,
  nextColorAfter,
  parsePaletteInput,
  readLibrary,
  removeFromLibrary,
  resizePalette,
  saveToLibrary,
  themeToCss,
  themeToDtcg,
} from './lib/palette-tools.js'
import { initSentry } from './lib/sentry.js'

const POSTHOG_KEY = process.env.POSTHOG_KEY || ''
const POSTHOG_HOST = process.env.POSTHOG_HOST || ''

if (POSTHOG_KEY) {
  try {
    posthog.init(POSTHOG_KEY, {
      api_host: POSTHOG_HOST,
      capture_pageview: true,
      capture_pageleave: true,
    })
  } catch (e) {
    console.warn('PostHog analytics failed to initialize:', e)
  }
}

// Error reporting loads after startup and stays off unless SENTRY_DSN is set.
window.setTimeout(initSentry, 1500)

// DOM Elements
const hexInput = document.getElementById('hexInput')
const inputColor = document.getElementById('inputColor')
const alteredColor = document.getElementById('alteredColor')
const alteredColorText = document.getElementById('alteredColorText')
const slider = document.getElementById('slider')
const sliderText = document.getElementById('sliderText')
const lightenText = document.getElementById('lightenText')
const darkenText = document.getElementById('darkenText')
const toggleBtn = document.getElementById('toggleBtn')
const saturationSlider = document.getElementById('saturationSlider')
const saturationText = document.getElementById('saturationText')
const hueSlider = document.getElementById('hueSlider')
const hueText = document.getElementById('hueText')
const copyButton = document.getElementById('copyButton')
const applyButton = document.getElementById('applyButton')
const colorHistory = document.getElementById('colorHistory')

// Add new DOM elements
const colorPicker = document.getElementById('colorPicker')
const inputColorHex = document.getElementById('inputColorHex')
const inputColorRgb = document.getElementById('inputColorRgb')
const inputColorHsl = document.getElementById('inputColorHsl')
const alteredColorHex = document.getElementById('alteredColorHex')
const alteredColorRgb = document.getElementById('alteredColorRgb')
const alteredColorHsl = document.getElementById('alteredColorHsl')

// OKLCH DOM elements
const inputColorOklch = document.getElementById('inputColorOklch')
const alteredColorOklch = document.getElementById('alteredColorOklch')
const colorName = document.getElementById('colorName')
const modifiedColorName = document.getElementById('modifiedColorName')
const clearHistoryBtn = document.getElementById('clearHistory')
const complementaryBtn = document.getElementById('complementaryBtn')
const analogousBtn = document.getElementById('analogousBtn')
const triadicBtn = document.getElementById('triadicBtn')
const splitComplementaryBtn = document.getElementById('splitComplementaryBtn')
const squareBtn = document.getElementById('squareBtn')
const compoundBtn = document.getElementById('compoundBtn')
const schemeColors = document.getElementById('schemeColors')

// Constants
const MAX_HISTORY = 20
const MAX_UNDO_HISTORY = 50

// Undo/Redo State
const undoStack = []
let undoPointer = -1
let isUndoRedoAction = false

// Culori converters
const toOklch = converter('oklch')
const _toRgb = converter('rgb')

// State
let currentColor = {
  hex: '#c6d5ac',
  rgb: { r: 198, g: 213, b: 172 },
  hsl: { h: 80, s: 33, l: 75 },
  oklch: { l: 0.85, c: 0.05, h: 120 },
}

// Color History
let colorHistoryArray = (() => {
  try {
    return JSON.parse(localStorage.getItem('colorHistory')) || []
  } catch (e) {
    console.warn('Failed to load color history from localStorage:', e)
    return []
  }
})()

// Color Names Database - Comprehensive (based on Name That Color algorithm)
// This is a comprehensive version with 1883 carefully selected color names
const colorNamesData = [
  ['000000', 'Black'],
  ['000080', 'Navy Blue'],
  ['0000C8', 'Dark Blue'],
  ['0000FF', 'Blue'],
  ['000741', 'Stratos'],
  ['001B1C', 'Swamp'],
  ['002387', 'Resolution Blue'],
  ['002900', 'Deep Fir'],
  ['002E20', 'Burnham'],
  ['002FA7', 'International Klein Blue'],
  ['003153', 'Prussian Blue'],
  ['003366', 'Midnight Blue'],
  ['003399', 'Smalt'],
  ['003532', 'Deep Teal'],
  ['003E40', 'Cyprus'],
  ['004620', 'Kaitoke Green'],
  ['0047AB', 'Cobalt'],
  ['004816', 'Crusoe'],
  ['004950', 'Sherpa Blue'],
  ['0056A7', 'Endeavour'],
  ['00581A', 'Camarone'],
  ['0066CC', 'Science Blue'],
  ['0066FF', 'Blue Ribbon'],
  ['00755E', 'Tropical Rain Forest'],
  ['0076A3', 'Allports'],
  ['007BA7', 'Cerulean'],
  ['007EC7', 'Lochmara'],
  ['007FFF', 'Azure Radiance'],
  ['008080', 'Teal'],
  ['0095B6', 'Bondi Blue'],
  ['009DC4', 'Pacific Blue'],
  ['00A693', 'Persian Green'],
  ['00A86B', 'Jade'],
  ['00BFFF', 'Deep Sky Blue'],
  ['00CC99', 'Caribbean Green'],
  ['00CCCC', "Robin's Egg Blue"],
  ['00FF00', 'Green'],
  ['00FF7F', 'Spring Green'],
  ['00FFFF', 'Cyan / Aqua'],
  ['010D1A', 'Blue Charcoal'],
  ['011635', 'Midnight'],
  ['013220', 'Holly'],
  ['01361C', 'Daintree'],
  ['01371A', 'Cardin Green'],
  ['014B43', 'County Green'],
  ['015E85', 'Astronaut Blue'],
  ['016162', 'Regal Blue'],
  ['016D39', 'Aqua Deep'],
  ['01796F', 'Pine Green'],
  ['017987', 'Blue Lagoon'],
  ['01826B', 'Deep Sea'],
  ['01A368', 'Green Haze'],
  ['022D15', 'English Holly'],
  ['02402C', 'Sherwood Green'],
  ['02478E', 'Congress Blue'],
  ['024E46', 'Evening Sea'],
  ['026395', 'Bahama Blue'],
  ['02866F', 'Observatory'],
  ['02A4D3', 'Cerulean'],
  ['03163C', 'Tangaroa'],
  ['032B52', 'Green Vogue'],
  ['036A6E', 'Mosque'],
  ['041004', 'Midnight Moss'],
  ['041322', 'Black Pearl'],
  ['042E4C', 'Blue Whale'],
  ['044022', 'Zuccini'],
  ['044259', 'Teal Blue'],
  ['051040', 'Deep Cove'],
  ['051657', 'Gulf Blue'],
  ['055989', 'Venice Blue'],
  ['056F57', 'Watercourse'],
  ['062A78', 'Catalina Blue'],
  ['063537', 'Tiber'],
  ['069B81', 'Gossamer'],
  ['06A189', 'Niagara'],
  ['073A50', 'Tarawera'],
  ['080110', 'Jaguar'],
  ['081910', 'Black Bean'],
  ['0A6906', 'Deep Forest Green'],
  ['0A6F75', 'Atoll'],
  ['0B0B0B', 'Cod Gray'],
  ['0B0F08', 'Marshland'],
  ['0B1107', 'Gordons Green'],
  ['0B1304', 'Black Forest'],
  ['0B6207', 'San Felix'],
  ['0BDA51', 'Malachite'],
  ['0C0B1D', 'Ebony'],
  ['0C0D0F', 'Woodsmoke'],
  ['0C1911', 'Racing Green'],
  ['0C7A79', 'Surfie Green'],
  ['0C8990', 'Blue Chill'],
  ['0D0332', 'Black Rock'],
  ['0D1117', 'Bunker'],
  ['0D1C19', 'Aztec'],
  ['0D2E1C', 'Bush'],
  ['0E0E18', 'Cinder'],
  ['0E2A30', 'Firefly'],
  ['0F2D9E', 'Torea Bay'],
  ['10121D', 'Vulcan'],
  ['101405', 'Green Waterloo'],
  ['105852', 'Eden'],
  ['110C6C', 'Arapawa'],
  ['120A8F', 'Ultramarine'],
  ['123447', 'Elephant'],
  ['126B40', 'Jewel'],
  ['130000', 'Diesel'],
  ['130A06', 'Asphalt'],
  ['13264D', 'Blue Zodiac'],
  ['134F19', 'Parsley'],
  ['140600', 'Nero'],
  ['1450AA', 'Tory Blue'],
  ['148B37', 'Bunting'],
  ['154406', 'Verdun Green'],
  ['191970', 'Midnight Blue'],
  ['1B0245', 'Violet'],
  ['1B1B1B', 'Eerie Black'],
  ['1C1208', 'Karaka'],
  ['1C1E13', 'El Paso'],
  ['1C39BB', 'Persian Blue'],
  ['1C402E', 'Burnished Gold'],
  ['1D6142', 'Fun Green'],
  ['1E0F04', 'Tamarind'],
  ['1E1609', 'Creole'],
  ['1E1708', 'Karry'],
  ['1E385B', 'Prussian Blue'],
  ['1E433C', 'Blue Stone'],
  ['1E90FF', 'Dodger Blue'],
  ['1E9AB0', 'Eastern Blue'],
  ['1F3438', 'Aztec'],
  ['1FC2C2', 'Turquoise'],
  ['20208D', 'Jacksons Purple'],
  ['202E54', 'Cloud Burst'],
  ['204852', 'Blue Dianne'],
  ['211A0E', 'Eternity'],
  ['220878', 'Deep Blue'],
  ['228B22', 'Forest Green'],
  ['22FFFF', 'Bright Turquoise'],
  ['233418', 'Pine Tree'],
  ['23297A', 'Bay of Many'],
  ['242A1D', 'Log Cabin'],
  ['24500F', 'Turtle Green'],
  ['251706', 'Black Olive'],
  ['25272C', 'Outer Space'],
  ['25311C', 'Palm Green'],
  ['253529', 'Hunter Green'],
  ['263E28', 'Everglade'],
  ['26428B', 'St Tropaz'],
  ['266696', 'Deep Cerulean'],
  ['26A6A6', 'Light Sea Green'],
  ['27504B', 'Plantation'],
  ['278A5B', 'Green Pea'],
  ['281E15', 'Wood Bark'],
  ['293432', 'Heavy Metal'],
  ['29AB87', 'Jungle Green'],
  ['2B3228', 'Outer Space'],
  ['2B3F26', 'Turtle Green'],
  ['2C3E50', 'Tuna'],
  ['2E2D88', 'Jacarta'],
  ['2E3F62', 'Madison'],
  ['2E8B57', 'Sea Green'],
  ['2F270E', 'Olive'],
  ['2F4F4F', 'Dark Slate Gray'],
  ['2F6168', 'Blue Bayoux'],
  ['2F847C', 'Ming'],
  ['306030', 'Fern Green'],
  ['312A29', 'Jon'],
  ['313C45', 'Outer Space'],
  ['318CE7', 'Bleu De France'],
  ['32127A', 'Persian Indigo'],
  ['32174D', 'Russian Violet'],
  ['324AB2', 'Cerulean Blue'],
  ['325D52', 'Eden'],
  ['327C14', 'La Palma'],
  ['328327', 'Forest Green'],
  ['32CD32', 'Lime Green'],
  ['341515', 'Aubergine'],
  ['343434', 'Mine Shaft'],
  ['350036', 'Plum'],
  ['351C75', 'Paua'],
  ['353542', 'Martinique'],
  ['354E8C', 'St Tropaz'],
  ['360079', 'Indigo'],
  ['363050', 'Revolver'],
  ['365C5D', 'Oracle'],
  ['37290E', 'Bronze Olive'],
  ['373021', 'Black Olive'],
  ['377475', 'Half Baked'],
  ['382C1E', 'Dark Rum'],
  ['382E1C', 'Woodrush'],
  ['3834A0', 'Governor Bay'],
  ['386150', 'Viridian'],
  ['38978D', 'Lochinvar'],
  ['39403E', 'Tundora'],
  ['396413', 'Bilbao'],
  ['3980C6', 'Curious Blue'],
  ['39AD48', 'Shamrock Green'],
  ['3A3A38', 'Tuatara'],
  ['3A4B47', 'Heavy Metal'],
  ['3B3910', 'Saratoga'],
  ['3B5323', 'Hunter Green'],
  ['3B7A57', 'Amazon'],
  ['3C0878', 'Pigment Indigo'],
  ['3C3910', 'Bronze'],
  ['3C4151', 'River Bed'],
  ['3CB371', 'Medium Sea Green'],
  ['3D0C02', 'Black Bean'],
  ['3D2B1F', 'Bistre'],
  ['3E2B23', 'Treehouse'],
  ['3E3A44', 'Shark'],
  ['3EB489', 'Mint'],
  ['3F2109', 'Milk Chocolate'],
  ['3F2500', 'Deep Bronze'],
  ['3F3002', 'Deep Bronze'],
  ['3F307F', 'Meteorite'],
  ['3FC1AA', 'Sea Green'],
  ['40826D', 'Viridian'],
  ['40A860', 'Chateau Green'],
  ['410056', 'Imperial Purple'],
  ['4169E1', 'Royal Blue'],
  ['417DC1', 'San Marino'],
  ['420303', 'Temptress'],
  ['423921', 'Mikado'],
  ['427977', 'Ming'],
  ['431560', 'Scarlet Gum'],
  ['433120', 'Deep Oak'],
  ['43464B', 'Arsenic'],
  ['43B3AE', 'Keppel'],
  ['43C6DB', 'Turquoise Blue'],
  ['44012D', 'Claret'],
  ['441099', 'Indigo'],
  ['44111F', 'Heath'],
  ['442D25', 'Cocoa Bean'],
  ['444954', 'Mako'],
  ['454936', 'Kelp'],
  ['456CAC', 'San Marino'],
  ['45B1E8', 'Summer Sky'],
  ['465945', 'Nandor'],
  ['465D87', 'Wedgewood'],
  ['466CAB', 'Havelock Blue'],
  ['467979', 'Cutty Sark'],
  ['47456D', 'Martinique'],
  ['483C32', 'Taupe'],
  ['48531F', 'Verdun Green'],
  ['49170C', 'Persian Plum'],
  ['4A2D5D', 'Bossanova'],
  ['4A3004', 'Dark Rum'],
  ['4A3324', 'Brown Bramble'],
  ['4A444B', 'Gravel'],
  ['4A4A4A', 'Tundora'],
  ['4A4E5A', 'Trout'],
  ['4A766E', 'Cutty Sark'],
  ['4A90E2', 'Curious Blue'],
  ['4B0082', 'Indigo'],
  ['4B3621', 'Deep Coffee'],
  ['4B5D52', 'Feldgrau'],
  ['4C3024', 'Saddle Brown'],
  ['4C4F56', 'Mako'],
  ['4D0135', 'Bordeaux'],
  ['4D0A18', 'Cab Sav'],
  ['4D2410', 'Saddle'],
  ['4D3E3F', 'Woody Brown'],
  ['4E2A5A', 'Purple Taupe'],
  ['4E420C', 'Bronze Olive'],
  ['4F1C70', 'Honey Flower'],
  ['4F2398', 'Purple Heart'],
  ['4F4244', 'Liver'],
  ['4F9D5D', 'Fern'],
  ['500000', 'Black Maroon'],
  ['501199', 'Blue Gem'],
  ['503451', 'Affair'],
  ['507096', 'Kashmir Blue'],
  ['50C878', 'Emerald'],
  ['514649', 'Woody Brown'],
  ['516E3D', 'Glade Green'],
  ['517C63', 'Viridian Green'],
  ['520C17', 'Black Rose'],
  ['524D50', 'Chicago'],
  ['534491', 'Daisy Bush'],
  ['536895', 'Wedgewood'],
  ['537050', 'Finlandia'],
  ['53824B', 'Fern'],
  ['541012', 'Black Rose'],
  ['544333', 'Deep Bronze'],
  ['54534D', 'Chicago'],
  ['549019', 'Sushi'],
  ['551B8C', 'Seance'],
  ['554545', 'Emperor'],
  ['555B10', 'Verdun Green'],
  ['556600', 'Avocado'],
  ['556B2F', 'Dark Olive Green'],
  ['55DDE0', 'Turquoise'],
  ['564B47', 'Emperor'],
  ['565551', 'Chicago'],
  ['566555', 'Finlandia'],
  ['567572', 'Sirocco'],
  ['569D79', 'Aqua Forest'],
  ['56B4BE', 'Fountain Blue'],
  ['578363', 'Hippie Green'],
  ['583401', 'Dark Goldenrod'],
  ['583580', 'Daisy Bush'],
  ['588199', 'Gothic'],
  ['58E73F', 'Screamin Green'],
  ['5946B2', 'Gigas'],
  ['597368', 'Como'],
  ['5A0E15', 'Rosewood'],
  ['5A4FCF', 'Slate Blue'],
  ['5A5F68', 'Shuttle Gray'],
  ['5A6351', 'Finlandia'],
  ['5B3013', 'Bracken'],
  ['5B5348', 'Flint'],
  ['5B5D5E', 'Chicago'],
  ['5B8930', 'Bilbao'],
  ['5BA5A5', 'Fountain Blue'],
  ['5C0120', 'Black Rose'],
  ['5C0536', 'Claret'],
  ['5C5D5A', 'Chicago'],
  ['5C9291', 'Half Baked'],
  ['5D1E0F', 'Brown Bramble'],
  ['5D57AA', 'Gigas'],
  ['5D5C51', 'Flint'],
  ['5D89BA', 'Steel Blue'],
  ['5DA19F', 'Fountain Blue'],
  ['5DA2AC', 'Fountain Blue'],
  ['5E483E', 'Cork'],
  ['5E5D3B', 'Woodland'],
  ['5F3D26', 'Jambalaya'],
  ['5F5F6E', 'Scarpa Flow'],
  ['5F8A8B', 'Gothic'],
  ['5FA778', 'Aqua Forest'],
  ['5FB3AC', 'Tradewind'],
  ['604913', 'Horses Neck'],
  ['605B73', 'Smoky'],
  ['606E68', 'Pale Sky'],
  ['6093D1', 'Danube'],
  ['612718', 'Hairy Heath'],
  ['614051', 'Eggplant'],
  ['615C4F', 'Flint'],
  ['618F90', 'Gumbo'],
  ['619292', 'Smalt Blue'],
  ['61845F', 'Hippie Green'],
  ['622F30', 'Sanguine Brown'],
  ['623F2D', 'Jambalaya'],
  ['624E9A', 'Butterfly Bush'],
  ['625119', 'Bronze'],
  ['626649', 'Woodland'],
  ['627C63', 'Camouflage Green'],
  ['62B1F6', 'Malibu'],
  ['6318C9', 'Grape'],
  ['633C2B', 'Dark Oak'],
  ['636F22', 'Pacifika'],
  ['63B76C', 'Fern'],
  ['6456B7', 'Blue Marguerite'],
  ['646077', 'Scarpa Flow'],
  ['648C66', 'Highland'],
  ['64A5A5', 'Tradewind'],
  ['653D54', 'Cosmic'],
  ['660045', 'Tyrian Purple'],
  ['66023C', 'Tyrian Purple'],
  ['661010', 'Rosewood'],
  ['66424D', 'Woody Brown'],
  ['664228', 'Bracken'],
  ['6651A2', 'Blue Marguerite'],
  ['669999', 'Ziggurat'],
  ['66B58F', 'Keppel'],
  ['66CDAA', 'Medium Aquamarine'],
  ['66FF00', 'Bright Green'],
  ['670706', 'Mahogany'],
  ['678975', 'Patina'],
  ['67A712', 'Apple'],
  ['67D53D', 'Mantis'],
  ['681C23', 'Tamarind'],
  ['682860', 'Finn'],
  ['685558', 'Falcon'],
  ['6867A7', 'Scampi'],
  ['689D71', 'Highland'],
  ['68A829', 'Lima'],
  ['68838B', 'Cadet Blue'],
  ['6897BB', 'Air Force Blue'],
  ['6913E5', 'Electric Violet'],
  ['693E6B', 'Finn'],
  ['693F2B', 'Pickled Bean'],
  ['6960EC', 'Slate Blue'],
  ['696268', 'Dove Gray'],
  ['696969', 'Dim Gray'],
  ['69D84F', 'Mantis'],
  ['6A442E', 'Pickled Bean'],
  ['6A5ACD', 'Slate Blue'],
  ['6A6051', 'Flint'],
  ['6B2A14', 'Mahogany'],
  ['6B3FA0', 'Vivid Violet'],
  ['6B4423', 'Dark Brown'],
  ['6B4E31', 'Umber'],
  ['6B5755', 'Falcon'],
  ['6B8BA2', 'Gothic'],
  ['6B8E23', 'Olive Drab'],
  ['6C3461', 'Affair'],
  ['6C541E', 'West Coast'],
  ['6CDAE7', 'Turquoise Blue'],
  ['6D0101', 'Rosewood'],
  ['6D5E54', 'Stormy Weather'],
  ['6D6C6C', 'Dove Gray'],
  ['6D8D5F', 'Highland'],
  ['6D9292', 'Ziggurat'],
  ['6E0902', 'Dark Tan'],
  ['6E1D14', 'Mahogany'],
  ['6E4826', 'Dark Brown'],
  ['6E4B26', 'Dark Brown'],
  ['6E6D57', 'Arrowtown'],
  ['6E7783', 'Pale Sky'],
  ['6EAEA1', 'Gulf Stream'],
  ['6F440C', 'Nutmeg'],
  ['6F6A61', 'Flint'],
  ['6F6B58', 'Arrowtown'],
  ['6F7874', 'Rolling Stone'],
  ['6F8E63', 'Hippie Green'],
  ['6FD0C5', 'Monte Carlo'],
  ['701C1C', 'Moccaccino'],
  ['703642', 'Tawny Port'],
  ['704214', 'Sepia'],
  ['704A07', 'Antique Bronze'],
  ['705859', 'Ferra'],
  ['707070', 'Gray'],
  ['708090', 'Slate Gray'],
  ['70DB93', 'Aquamarine'],
  ['711A00', 'Kenyan Copper'],
  ['714693', 'Eminence'],
  ['71B5D8', 'Half Baked'],
  ['7231D8', 'Blue Violet'],
  ['7233A3', 'Studio'],
  ['724A2F', 'Semi Sweet'],
  ['726D4E', 'Arrowtown'],
  ['727B89', 'Pale Sky'],
  ['72A8BC', 'Neptune'],
  ['731E8F', 'Vivid Violet'],
  ['734A12', 'Antique Bronze'],
  ['736C9F', 'Deluge'],
  ['736D58', 'Pablo'],
  ['737829', 'Pacifika'],
  ['738678', 'Xanadu'],
  ['73C2FB', 'Maya Blue'],
  ['7400DC', 'Electric Violet'],
  ['7400F4', 'Violet'],
  ['742A04', 'Cinnamon'],
  ['746CC0', 'Blue Marguerite'],
  ['747D63', 'Axolotl'],
  ['747D83', 'Rolling Stone'],
  ['74C365', 'Mantis'],
  ['755A57', 'Russett'],
  ['758000', 'Pacifika'],
  ['759596', 'Gumbo'],
  ['75AADB', 'Cornflower'],
  ['75B412', 'Lima'],
  ['762422', 'Persian Plum'],
  ['764F1F', 'Sepia'],
  ['766EC8', 'Blue Marguerite'],
  ['770737', 'Claret'],
  ['778099', 'Pigeon Post'],
  ['778120', 'Pacifika'],
  ['779E86', 'Padua'],
  ['77DD77', 'Pastel Green'],
  ['780109', 'Rosewood'],
  ['782D19', 'Cumin'],
  ['782F16', 'Cumin'],
  ['783D49', 'Cosmic'],
  ['78866B', 'Camouflage Green'],
  ['788A25', 'Trendy Green'],
  ['789B73', 'Amulet'],
  ['7914FF', 'Electric Violet'],
  ['793D52', 'Finn'],
  ['795D4C', 'Quincy'],
  ['796878', 'Rum'],
  ['796989', 'Mountbatten Pink'],
  ['796A78', 'Fedora'],
  ['7977A5', 'Deluge'],
  ['79A5A1', 'Acapulco'],
  ['79DEEC', 'Turquoise Blue'],
  ['7A013A', 'Camelot'],
  ['7A0D2B', 'Claret'],
  ['7A0F0B', 'Mahogany'],
  ['7A5B3F', 'Quincy'],
  ['7A7A7A', 'Gray'],
  ['7A89B8', 'Ship Cove'],
  ['7AB1CC', 'Danube'],
  ['7AC5CD', 'Cadet Blue'],
  ['7AE7BF', 'Aquamarine'],
  ['7B1113', 'Merlot'],
  ['7B3F00', 'Cinnamon'],
  ['7B6660', 'Ferra'],
  ['7BA05B', 'Asparagus'],
  ['7C0A02', 'Kenyan Copper'],
  ['7C1C05', 'Kenyan Copper'],
  ['7C7631', 'Pacifika'],
  ['7C778A', 'Lavender Gray'],
  ['7C7B7A', 'Ironside Gray'],
  ['7C7B82', 'Fedora'],
  ['7C8531', 'Trendy Green'],
  ['7C9ED9', 'Vista Blue'],
  ['7CB0A1', 'Gulf Stream'],
  ['7CB7BB', 'Ziggurat'],
  ['7D2C14', 'Paarl'],
  ['7D7462', 'Flax Smoke'],
  ['7D7C72', 'Lemon Grass'],
  ['7DD8C6', 'Bermuda'],
  ['7E1E9C', 'Purple Heart'],
  ['7E3A15', 'Bracken'],
  ['7E3D38', 'Nutwood'],
  ['7E5E60', 'Russett'],
  ['7E6A57', 'Cement'],
  ['7E7694', 'Amethyst Smoke'],
  ['7ED4E6', 'Sky Blue'],
  ['7F00FF', 'Violet'],
  ['7F1734', 'Paprika'],
  ['7F3A02', 'Antique Bronze'],
  ['7F626D', 'Empress'],
  ['7F7E65', 'Olive Haze'],
  ['7F76D3', 'Slate Blue'],
  ['7F7F7F', 'Gray'],
  ['7FFF00', 'Chartreuse'],
  ['7FFFD4', 'Aquamarine'],
  ['800000', 'Maroon'],
  ['800020', 'Burgundy'],
  ['800B47', 'Rose Bud Cherry'],
  ['800E2D', 'Monarch'],
  ['801818', 'Falu Red'],
  ['80341F', 'Cumin'],
  ['803F62', 'Cosmic'],
  ['80461B', 'Russet'],
  ['805B87', 'Trendy Pink'],
  ['808000', 'Olive'],
  ['808080', 'Gray'],
  ['80B3AE', 'Gulf Stream'],
  ['80B3C4', 'Neptune'],
  ['80CCEA', 'Sky Blue'],
  ['81422C', 'Paarl'],
  ['816E71', 'Empress'],
  ['817377', 'Bazaar'],
  ['819885', 'Envy'],
  ['81D7D8', 'Turquoise Blue'],
  ['820000', 'Maroon'],
  ['828685', 'Gunsmoke'],
  ['828F72', 'Xanadu'],
  ['82983D', 'Sushi'],
  ['82A4F2', 'Cornflower'],
  ['830303', 'Mahogany'],
  ['831923', 'Paprika'],
  ['836141', 'Semi Sweet'],
  ['836FFF', 'Slate Blue'],
  ['838996', 'Waterloo'],
  ['83AA5D', 'Chelsea Cucumber'],
  ['83D0C6', 'Monte Carlo'],
  ['843179', 'Plum'],
  ['84DE02', 'Green Yellow'],
  ['855E42', 'Dark Wood'],
  ['8581D9', 'Chetwode Blue'],
  ['858470', 'Green Spring'],
  ['859FAF', 'Submarine'],
  ['85B3D1', 'Glacier'],
  ['860111', 'Rosewood'],
  ['863C3C', 'Stiletto'],
  ['86483C', 'Au Chico'],
  ['864D1E', 'Russet'],
  ['8671B8', 'Deluge'],
  ['868974', 'Xanadu'],
  ['86949F', 'Regent Gray'],
  ['871550', 'Flirt'],
  ['87421F', 'Russet'],
  ['877C7B', 'Hurricane'],
  ['878D91', 'Oslo Gray'],
  ['87AB39', 'Sushi'],
  ['87CEEB', 'Sky Blue'],
  ['87CEFA', 'Light Sky Blue'],
  ['880085', 'Dark Magenta'],
  ['893456', 'Camelot'],
  ['893843', 'Solid Pink'],
  ['894367', 'Cannon Pink'],
  ['895B44', 'Spicy Mix'],
  ['8959A8', 'Trendy Pink'],
  ['8A0324', 'Pohutukawa'],
  ['8A3324', 'Falu Red'],
  ['8A496B', 'Cannon Pink'],
  ['8A6F30', 'Bronze'],
  ['8A6F64', 'Leather'],
  ['8A7F8D', 'Amethyst Smoke'],
  ['8A8360', 'Gurkha'],
  ['8A8389', 'Taupe Gray'],
  ['8A8F8A', 'Stack'],
  ['8AB9F1', 'Jordy Blue'],
  ['8B008B', 'Dark Magenta'],
  ['8B0723', 'Pohutukawa'],
  ['8B1D1C', 'Merlot'],
  ['8B3103', 'Cinnamon'],
  ['8B4513', 'Saddle Brown'],
  ['8B4726', 'Nutmeg'],
  ['8B4789', 'Plum'],
  ['8B658B', 'Plum'],
  ['8B7500', 'Dark Goldenrod'],
  ['8B7E66', 'Sand Dune'],
  ['8B8470', 'Spring Wood'],
  ['8B847E', 'Schooner'],
  ['8B8680', 'Concord'],
  ['8B8989', 'Suva Gray'],
  ['8C472F', 'Red Robin'],
  ['8C5738', 'Rope'],
  ['8C6495', 'Amethyst Smoke'],
  ['8D0226', 'Pohutukawa'],
  ['8D3226', 'Brown Rust'],
  ['8D3D38', 'Nutwood'],
  ['8D4F42', 'Ironside'],
  ['8D7662', 'Sand Dune'],
  ['8DA8CC', 'Polo Blue'],
  ['8DB600', 'Apple'],
  ['8DD9CC', 'Bermuda'],
  ['8E0000', 'Dark Red'],
  ['8E4D1E', 'Dark Tan'],
  ['8E6F70', 'Pharlap'],
  ['8E7F61', 'Flax Smoke'],
  ['8E8B82', 'Stone'],
  ['8F021C', 'Pohutukawa'],
  ['8F3E33', 'Spicy Mix'],
  ['8F4B0E', 'Dark Goldenrod'],
  ['8F54B1', 'Deluge'],
  ['8F8176', 'Squirrel'],
  ['8F8CE7', 'Portage'],
  ['8F9779', 'Artichoke'],
  ['8FBC8F', 'Dark Sea Green'],
  ['8FD6B4', 'Bermuda'],
  ['8FF2C8', 'Bermuda'],
  ['900020', 'Burgundy'],
  ['907874', 'Opium'],
  ['907B71', 'Squirrel'],
  ['908D39', 'Sycamore'],
  ['90E4C1', 'Bermuda'],
  ['912D2B', 'Old Brick'],
  ['9131AF', 'Violet'],
  ['916E99', 'Amethyst Smoke'],
  ['917319', 'Bronze'],
  ['91A3B0', 'Cadet Blue'],
  ['9260C5', 'Medium Purple'],
  ['92B1B6', 'Submarine'],
  ['93CCEA', 'Light Blue'],
  ['9400D3', 'Dark Violet'],
  ['940073', 'Plum'],
  ['948771', 'Arrowtown'],
  ['950015', 'Pohutukawa'],
  ['954535', 'Cinnamon'],
  ['956387', 'Trendy Pink'],
  ['959396', 'Suva Gray'],
  ['95C8D8', 'Light Blue'],
  ['960018', 'Carmine'],
  ['964B00', 'Brown'],
  ['967059', 'Leather'],
  ['967117', 'Sandy Brown'],
  ['967B68', 'Sand Dune'],
  ['969696', 'Dusty Gray'],
  ['96BBAB', 'Summer Green'],
  ['97605D', 'Rose Taupe'],
  ['978A84', 'Zorba'],
  ['982900', 'Totem Pole'],
  ['983D61', 'Rose Dust'],
  ['9874D3', 'Amethyst'],
  ['98777B', 'Bazaar'],
  ['98BF64', 'Olivine'],
  ['98D98E', 'Dark Sea Green'],
  ['98FF98', 'Mint Green'],
  ['990066', 'Eggplant'],
  ['991199', 'Dark Magenta'],
  ['9932CC', 'Dark Orchid'],
  ['99362A', 'Cognac'],
  ['994E41', 'Sepia Skin'],
  ['9958BB', 'Amethyst'],
  ['996515', 'Golden Brown'],
  ['996633', 'Kumera'],
  ['996666', 'Copper Rose'],
  ['9973D5', 'Amethyst'],
  ['99917B', 'Pale Oyster'],
  ['9999CC', 'Blue Bell'],
  ['99AA6D', 'Green Yellow'],
  ['99EE90', 'Pale Green'],
  ['9A0200', 'Sangria'],
  ['9A3820', 'Totem Pole'],
  ['9A6E61', 'Leather'],
  ['9AA0A8', 'Nobel'],
  ['9AB973', 'Chelsea Cucumber'],
  ['9ACD32', 'Yellow Green'],
  ['9AFF9A', 'Mint Green'],
  ['9B111E', 'Ruby Red'],
  ['9B2D30', 'Stiletto'],
  ['9B4703', 'Orange Roughy'],
  ['9B6B5F', 'Pharlap'],
  ['9B7653', 'Dark Tan'],
  ['9B8F02', 'Olive'],
  ['9BB38B', 'Dark Sea Green'],
  ['9BC4E2', 'Sail'],
  ['9C2542', "Big Dip O'ruby"],
  ['9D5616', 'Golden Brown'],
  ['9D6B64', 'Pharlap'],
  ['9D9167', 'Sycamore'],
  ['9DC209', 'Citrus'],
  ['9DE5FF', 'Fresh Air'],
  ['9E1B32', 'Old Brick'],
  ['9E5302', 'Orange Roughy'],
  ['9E5B40', 'Sepia Skin'],
  ['9EA587', 'Artichoke'],
  ['9EA91F', 'Citron'],
  ['9EB1CD', 'Rock Blue'],
  ['9EDEE0', 'Powder Blue'],
  ['9F00C5', 'Dark Violet'],
  ['9F381D', 'Cognac'],
  ['9F5B2B', 'Pumpkin Spice'],
  ['9F5F9F', 'Violet'],
  ['9F8170', 'Pale Chestnut'],
  ['9FA0B1', 'Manatee'],
  ['9FD7D3', 'Sinbad'],
  ['9FDD8C', 'Feijoa'],
  ['A02712', 'Totem Pole'],
  ['A0522D', 'Sienna'],
  ['A05837', 'Sepia Skin'],
  ['A0785A', 'Leather'],
  ['A0D6B4', 'Bermuda'],
  ['A14F00', 'Ginger'],
  ['A15F3B', 'Semi Sweet'],
  ['A1ADB5', 'Casper'],
  ['A1C50A', 'Citrus'],
  ['A1DAD7', 'Aqua Island'],
  ['A1E9DE', 'Water Leaf'],
  ['A20070', 'Red Violet'],
  ['A23B6C', 'Rouge'],
  ['A25F2A', 'Semi Sweet'],
  ['A2A415', 'Bahia'],
  ['A2AAB3', 'Manatee'],
  ['A2AEAB', 'Edward'],
  ['A2C275', 'Olivine'],
  ['A2D9CE', 'Turquoise Blue'],
  ['A35A00', 'Tawny'],
  ['A36395', 'Violet'],
  ['A3807B', 'Thatch'],
  ['A3E3ED', 'Blizzard Blue'],
  ['A4A49D', 'Dawn'],
  ['A4A6D3', 'Blue Bell'],
  ['A4AF6E', 'Moss Green'],
  ['A4D7D1', 'Turquoise Blue'],
  ['A4DDED', 'Powder Blue'],
  ['A4F4F9', 'Light Blue'],
  ['A50B5E', 'Lipstick'],
  ['A5260A', 'Carnelian'],
  ['A52A2A', 'Brown'],
  ['A5F2F3', 'Celeste'],
  ['A62F20', 'Cognac'],
  ['A63A79', 'Fuchsia'],
  ['A65529', 'Pumpkin Spice'],
  ['A68B5B', 'Sandal'],
  ['A69279', 'Sandal'],
  ['A6A29A', 'Cloudy'],
  ['A6CA55', 'Conifer'],
  ['A6E7FF', 'Fresh Air'],
  ['A76BCF', 'Amethyst'],
  ['A7882C', 'Luxor Gold'],
  ['A7A07D', 'Locust'],
  ['A7FC00', 'Green Yellow'],
  ['A80B51', 'Lipstick'],
  ['A81C07', 'Carnelian'],
  ['A83731', 'Stiletto'],
  ['A84549', 'Stiletto'],
  ['A86515', 'Bronze'],
  ['A86B6B', 'Copper Rose'],
  ['A87878', 'Thatch'],
  ['A8989B', 'Thatch'],
  ['A899E6', 'Wisteria'],
  ['A8A589', 'Neutral Green'],
  ['A8A9AD', 'Quick Silver'],
  ['A8AE9C', 'Bud'],
  ['A8BFCA', 'Nepal'],
  ['A8C589', 'Olivine'],
  ['A8E3BD', 'Magic Mint'],
  ['A9227A', 'Jazzberry Jam'],
  ['A9A9A9', 'Dark Gray'],
  ['A9ACB6', 'Bombay'],
  ['A9B2C3', 'Link Water'],
  ['A9BA9D', 'Bud'],
  ['A9BE70', 'Olivine'],
  ['A9C6C2', 'Opal'],
  ['AA00CC', 'Dark Violet'],
  ['AA375A', 'Rouge'],
  ['AA4069', 'Rouge'],
  ['AA4203', 'Rust'],
  ['AA8B5B', 'Sandal'],
  ['AA8D6F', 'Sandal'],
  ['AAA5A9', 'Edward'],
  ['AAA9CD', 'Blue Bell'],
  ['AAAF8C', 'Green Mist'],
  ['AAB05D', 'Celery'],
  ['AAE0FA', 'Light Blue'],
  ['AB0563', 'Lipstick'],
  ['AB3472', 'Rouge'],
  ['AB4B52', 'English Rose'],
  ['AB9C66', 'Sandal'],
  ['ABA196', 'Zorba'],
  ['ABADAF', 'Nobel'],
  ['ABB1AF', 'Nobel'],
  ['ABBFC8', 'Casper'],
  ['AC1E44', 'Cardinal'],
  ['AC4034', 'Mojo'],
  ['AC91CE', 'Wisteria'],
  ['AC9E22', 'Lucky'],
  ['ACB78E', 'Sage'],
  ['ACCBB1', 'Surf'],
  ['ACDD4D', 'Yellow Green'],
  ['ACE1AF', 'Celadon'],
  ['AD781B', 'Golden Brown'],
  ['ADD8E6', 'Light Blue'],
  ['ADDFAD', 'Moss Green'],
  ['ADE6C4', 'Turquoise Blue'],
  ['ADFF2F', 'Green Yellow'],
  ['AE0C00', 'Fire Brick'],
  ['AE4560', 'Hippie Pink'],
  ['AE6020', 'Pumpkin Spice'],
  ['AE6C35', 'Mai Tai'],
  ['AE9F17', 'Lucky'],
  ['AEA04B', 'Olive Green'],
  ['AECFCF', 'Iceberg'],
  ['AEDBF4', 'Columbia Blue'],
  ['AEE1EC', 'Powder Blue'],
  ['AEEE9E', 'Light Green'],
  ['AF3F6F', 'Violet Red'],
  ['AF4035', 'Mojo'],
  ['AF4D43', 'Mojo'],
  ['AF593E', 'Orange Roughy'],
  ['AF6F09', 'Golden Brown'],
  ['AF8751', 'Mai Tai'],
  ['AF8F2C', 'Lucky'],
  ['AF9F1C', 'Lucky'],
  ['AFA09E', 'Nobel'],
  ['AFEEEE', 'Pale Turquoise'],
  ['B00149', 'Lipstick'],
  ['B01B2E', 'Cardinal'],
  ['B04C6A', 'Hippie Pink'],
  ['B05D54', 'Moderate Red'],
  ['B05E81', 'Cannon Pink'],
  ['B06608', 'Mai Tai'],
  ['B09A95', 'Martini'],
  ['B0AC94', 'Bud'],
  ['B0B7C6', 'Casper'],
  ['B0C4DE', 'Light Steel Blue'],
  ['B0E0E6', 'Powder Blue'],
  ['B0E313', 'Lime'],
  ['B10000', 'Bright Red'],
  ['B14A0B', 'Rust'],
  ['B16D52', 'Moderate Red'],
  ['B19461', 'Sandal'],
  ['B1A8A1', 'Nobel'],
  ['B1E2C1', 'Aqua Spring'],
  ['B1F4E7', 'Aqua Spring'],
  ['B22222', 'Fire Brick'],
  ['B23E72', 'Mulberry'],
  ['B2A1EA', 'Wisteria'],
  ['B2B0AE', 'Bombay'],
  ['B2DAEA', 'Light Blue'],
  ['B2EC5D', 'Yellow Green'],
  ['B3446C', 'Cerise'],
  ['B35213', 'Rust'],
  ['B3AB9A', 'Sisal'],
  ['B3AF95', 'Sisal'],
  ['B3C110', 'Lime'],
  ['B3C4A1', 'Sage'],
  ['B3CDAF', 'Sprout'],
  ['B42041', 'Lipstick'],
  ['B44668', 'Cerise'],
  ['B4B4B4', 'Silver'],
  ['B4CFD3', 'Opal'],
  ['B5651D', 'Light Brown'],
  ['B57281', 'English Rose'],
  ['B57EDC', 'Lavender'],
  ['B5A27F', 'Sandal'],
  ['B5AEB0', 'Nobel'],
  ['B5B35C', 'Olive Green'],
  ['B5D2CE', 'Jet Stream'],
  ['B5ECDF', 'Water Leaf'],
  ['B6316C', 'Rouge'],
  ['B64533', 'Mojo'],
  ['B6B095', 'Sisal'],
  ['B6BAA4', 'Bud'],
  ['B7410E', 'Rust'],
  ['B78727', 'Buttered Rum'],
  ['B78958', 'Mai Tai'],
  ['B79480', 'Sandal'],
  ['B7A458', 'Olive Green'],
  ['B7F0BE', 'Turquoise Blue'],
  ['B81104', 'Bright Red'],
  ['B87333', 'Copper'],
  ['B8860B', 'Dark Goldenrod'],
  ['B8989A', 'Martini'],
  ['B8A36D', 'Sandal'],
  ['B8B56A', 'Olive Green'],
  ['B8B799', 'Bud'],
  ['B8C1B1', 'Bud'],
  ['B8C25D', 'Olive Green'],
  ['B8E0F9', 'Light Blue'],
  ['B91B73', 'Red Violet'],
  ['B94E48', 'Chestnut'],
  ['B98D28', 'Lucky'],
  ['B99685', 'Quicksand'],
  ['B9B9B9', 'Silver'],
  ['B9C46A', 'Olive Green'],
  ['B9C8AC', 'Bud'],
  ['BA0101', 'Bright Red'],
  ['BA0C2F', 'Crimson'],
  ['BA450C', 'Rust'],
  ['BA55D3', 'Medium Orchid'],
  ['BA6F1E', 'Buttered Rum'],
  ['BA7F03', 'Golden Brown'],
  ['BAB1A2', 'Sisal'],
  ['BAC7C9', 'Opal'],
  ['BADA55', 'Lime'],
  ['BADBE5', 'Light Blue'],
  ['BAF1A1', 'Celadon'],
  ['BB3385', 'Red Violet'],
  ['BB8983', 'Quicksand'],
  ['BBD0C9', 'Surf'],
  ['BBD2E9', 'Light Blue'],
  ['BC5D58', 'Chestnut'],
  ['BC987E', 'Cashmere'],
  ['BCC7CD', 'Opal'],
  ['BCBDAC', 'Bud'],
  ['BCD4E6', 'Periwinkle'],
  ['BCF5A6', 'Yellow Green'],
  ['BD33A4', 'Fuchsia'],
  ['BD5D35', 'Pumpkin Spice'],
  ['BD9C85', 'Quicksand'],
  ['BDB0B0', 'Nobel'],
  ['BDB1A8', 'Sisal'],
  ['BDB2A1', 'Sisal'],
  ['BDB76B', 'Dark Khaki'],
  ['BDBBD7', 'Blue Bell'],
  ['BDBDC6', 'Blue Bell'],
  ['BDC8B3', 'Bud'],
  ['BDC9CE', 'Opal'],
  ['BDD6DB', 'Light Blue'],
  ['BDE8DC', 'Aqua Spring'],
  ['BDF6E6', 'Aqua Spring'],
  ['BE4F62', 'Chestnut'],
  ['BE5F33', 'Pumpkin Spice'],
  ['BE896F', 'Quicksand'],
  ['BE9494', 'Quicksand'],
  ['BEA413', 'Lucky'],
  ['BEA6C3', 'Pastel Purple'],
  ['BEB5A7', 'Sisal'],
  ['BEC0B4', 'Tasman'],
  ['BEC8D3', 'Casper'],
  ['BED0B1', 'Surf'],
  ['BEE64B', 'Conifer'],
  ['BEEBE9', 'Powder Blue'],
  ['BEEDBE', 'Light Green'],
  ['BF4F51', 'Chestnut'],
  ['BF5500', 'Rust'],
  ['BFB8B0', 'Sisal'],
  ['BFBED8', 'Blue Bell'],
  ['BFC1C2', 'Casper'],
  ['BFC7D7', 'Casper'],
  ['BFFF00', 'Lime'],
  ['C02942', 'Crimson'],
  ['C09B99', 'Quicksand'],
  ['C0C0C0', 'Silver'],
  ['C0D3B9', 'Surf'],
  ['C0D8B6', 'Surf'],
  ['C0E8D5', 'Surf'],
  ['C154C1', 'Fuchsia'],
  ['C1A004', 'Lucky'],
  ['C1B7A4', 'Sisal'],
  ['C1BAB0', 'Sisal'],
  ['C1BECD', 'Blue Bell'],
  ['C1C6C8', 'Casper'],
  ['C1D7B0', 'Surf'],
  ['C1DF21', 'Lime'],
  ['C1F07C', 'Yellow Green'],
  ['C27B35', 'Copper'],
  ['C2955D', 'Cashmere'],
  ['C2BDB6', 'Sisal'],
  ['C2CAC4', 'Edward'],
  ['C2D4B5', 'Surf'],
  ['C2E8E5', 'Powder Blue'],
  ['C32148', 'Maroon Flush'],
  ['C3B091', 'Sisal'],
  ['C3BFC1', 'Sisal'],
  ['C3C3BD', 'Tasman'],
  ['C3CDE6', 'Periwinkle'],
  ['C3D1D1', 'Opal'],
  ['C41E3A', 'Cardinal'],
  ['C45655', 'Chestnut'],
  ['C45719', 'Rust'],
  ['C46210', 'Rust'],
  ['C48379', 'Quicksand'],
  ['C4A16B', 'Cashmere'],
  ['C4C4BC', 'Tasman'],
  ['C4C8D5', 'Casper'],
  ['C4D0B0', 'Surf'],
  ['C4DFE6', 'Powder Blue'],
  ['C4F4EB', 'Aqua Spring'],
  ['C54B8C', 'Cerise'],
  ['C59922', 'Lucky'],
  ['C5994B', 'Cashmere'],
  ['C5DBCA', 'Surf'],
  ['C5E17A', 'Yellow Green'],
  ['C62D42', 'Crimson'],
  ['C6726B', 'English Rose'],
  ['C69191', 'Quicksand'],
  ['C6A84B', 'Lucky'],
  ['C6C3B5', 'Sisal'],
  ['C6C8BD', 'Tasman'],
  ['C6E610', 'Lime'],
  ['C71585', 'Medium Violet Red'],
  ['C7158D', 'Magenta'],
  ['C72E5F', 'Cerise'],
  ['C7372D', 'Mojo'],
  ['C74375', 'Cerise'],
  ['C7A488', 'Cashmere'],
  ['C7B5A6', 'Sisal'],
  ['C7BCA2', 'Sisal'],
  ['C7C1FF', 'Pale Blue'],
  ['C7C4BF', 'Sisal'],
  ['C7C9D5', 'Casper'],
  ['C7CD90', 'Sage'],
  ['C7DDE5', 'Powder Blue'],
  ['C889D0', 'Light Purple'],
  ['C8A2C8', 'Lilac'],
  ['C8A528', 'Lucky'],
  ['C8AABF', 'Lily'],
  ['C8B568', 'Lucky'],
  ['C8C8C8', 'Silver'],
  ['C8D458', 'Yellow Green'],
  ['C8D77D', 'Yellow Green'],
  ['C8E3D7', 'Surf'],
  ['C96323', 'Tenn'],
  ['C99415', 'Golden Brown'],
  ['C9A0DC', 'Wisteria'],
  ['C9B29B', 'Sisal'],
  ['C9B35B', 'Roti'],
  ['C9B93B', 'Roti'],
  ['C9C0BB', 'Sisal'],
  ['C9D9D2', 'Surf'],
  ['C9DE00', 'Lime'],
  ['C9DEFF', 'Tropical Blue'],
  ['C9FFE5', 'Mint Green'],
  ['CA3435', 'Crimson'],
  ['CAA885', 'Cashmere'],
  ['CABB48', 'Roti'],
  ['CABDBF', 'Sisal'],
  ['CADCD4', 'Surf'],
  ['CADET2', "Robin's Egg"],
  ['CAFE1E', 'Yellow Green'],
  ['CAF4FF', 'Light Cyan'],
  ['CB6D51', 'Red'],
  ['CB8FA9', 'Lily'],
  ['CBCAB6', 'Tasman'],
  ['CBD3B0', 'Surf'],
  ['CBDBD6', 'Surf'],
  ['CC0000', 'Red'],
  ['CC3333', 'Persian Red'],
  ['CC3399', 'Fuchsia Pink'],
  ['CC4E5C', 'Chestnut'],
  ['CC5500', 'Burnt Orange'],
  ['CC7722', 'Ochre'],
  ['CC8899', 'Puce'],
  ['CCCCCC', 'Very Light Gray'],
  ['CCCFF8', 'Lavender Blue'],
  ['CCFF00', 'Electric Lime'],
  ['CD5C5C', 'Indian Red'],
  ['CD6090', 'Hot Pink'],
  ['CD853F', 'Peru'],
  ['CDA4DE', 'Pastel Violet'],
  ['CDAF95', 'Cashmere'],
  ['CDD5D5', 'Silver Sand'],
  ['CDF4FF', 'Oyster Bay'],
  ['CE3E9A', 'Medium Orchid'],
  ['CE7928', 'Ochre'],
  ['CEBABA', 'Quicksand'],
  ['CEC291', 'Roti'],
  ['CEC7A7', 'Sisal'],
  ['CED1C7', 'Silver Sand'],
  ['CEE0DA', 'Surf'],
  ['CEE8E7', 'Powder Blue'],
  ['CFA0E9', 'Wisteria'],
  ['CFB53B', 'Old Gold'],
  ['CFCFC4', 'Silver Sand'],
  ['CFE5D2', 'Surf'],
  ['CFF9F3', 'Clear Day'],
  ['D05F04', 'Pumpkin'],
  ['D06DA1', 'Orchid Pink'],
  ['D07D12', 'Ochre'],
  ['D0A5C3', 'Lily'],
  ['D0BEF8', 'Mauve'],
  ['D0C0E5', 'Fog'],
  ['D0F0C0', 'Tea Green'],
  ['D18A29', 'Ochre'],
  ['D19275', 'Copper'],
  ['D19D51', 'Cashmere'],
  ['D1BEA8', 'Sisal'],
  ['D1C6B4', 'Sisal'],
  ['D1D2CA', 'Silver Sand'],
  ['D1D2DD', 'Casper'],
  ['D1E231', 'Lime'],
  ['D2691E', 'Chocolate'],
  ['D27D46', 'Copper'],
  ['D29EAA', 'English Rose'],
  ['D2B48C', 'Tan'],
  ['D2C3A5', 'Sisal'],
  ['D2D1CD', 'Silver Sand'],
  ['D2DA97', 'Deco'],
  ['D2F6DE', 'Mint'],
  ['D3CBBA', 'Sisal'],
  ['D3CDC5', 'Silver Sand'],
  ['D3DBCB', 'Surf'],
  ['D4002A', 'Lava'],
  ['D40E35', 'Crimson'],
  ['D470A2', 'Orchid'],
  ['D4BF8D', 'Sisal'],
  ['D4C4A8', 'Sisal'],
  ['D4CD16', 'Pear'],
  ['D4D7D9', 'Alto'],
  ['D4DFE2', 'Casper'],
  ['D4E2FC', 'Tropical Blue'],
  ['D50032', 'Crimson'],
  ['D54600', 'Tenne'],
  ['D591A4', 'Lily'],
  ['D59A6F', 'Copper'],
  ['D5D195', 'Deco'],
  ['D5F6E3', 'Mint'],
  ['D69188', 'Quicksand'],
  ['D6BF9F', 'Cashmere'],
  ['D6C562', 'Roti'],
  ['D6CEF6', 'Fog'],
  ['D6D6D1', 'Silver Sand'],
  ['D6E4E0', 'Powder Blue'],
  ['D6FFDB', 'Mint'],
  ['D7660D', 'Tangerine'],
  ['D773D8', 'Orchid'],
  ['D7837F', 'English Rose'],
  ['D7C498', 'Roti'],
  ['D7D0FF', 'Fog'],
  ['D7D7D7', 'Alto'],
  ['D8BFD8', 'Thistle'],
  ['D8C2D5', 'Thistle'],
  ['D8CAFA', 'Fog'],
  ['D8D8D8', 'Alto'],
  ['D8DADA', 'Silver Sand'],
  ['D8DCDB', 'Silver Sand'],
  ['D8E4F2', 'Alice Blue'],
  ['D9381E', 'Vermillion'],
  ['D94972', 'Cerise'],
  ['D95030', 'Vermillion'],
  ['D98695', 'Puce'],
  ['D99A6C', 'Copper'],
  ['D9B99B', 'Cashmere'],
  ['D9D6CF', 'Silver Sand'],
  ['D9DCC1', 'Celery'],
  ['D9E4F5', 'Alice Blue'],
  ['D9EEE1', 'Mint'],
  ['D9F7FF', 'Oyster Bay'],
  ['DA0017', 'Lava'],
  ['DA3287', 'Cerise'],
  ['DA5B38', 'Orange Red'],
  ['DA70D6', 'Orchid'],
  ['DA8A67', 'Copper'],
  ['DAA520', 'Goldenrod'],
  ['DAECD6', 'Mint'],
  ['DAF4F0', 'Foam'],
  ['DAFAFF', 'Oyster Bay'],
  ['DB5079', 'English Rose'],
  ['DB7093', 'Pale Violet Red'],
  ['DB9690', 'Quicksand'],
  ['DBDBDB', 'Alto'],
  ['DBFFF8', 'Foam'],
  ['DC0000', 'Lava'],
  ['DC143C', 'Crimson'],
  ['DCDCDC', 'Gainsboro'],
  ['DCE5DD', 'Mint'],
  ['DCF0EA', 'Mint'],
  ['DD4132', 'Flame'],
  ['DD9475', 'Copper'],
  ['DDA0DD', 'Plum'],
  ['DDADAF', 'English Rose'],
  ['DDEAE3', 'Mint'],
  ['DDR1E7', 'Mint'],
  ['DE3163', 'Cerise'],
  ['DE6360', 'Froly'],
  ['DE6FA1', 'Orchid Pink'],
  ['DEA681', 'Cashmere'],
  ['DEB887', 'Burlywood'],
  ['DEC196', 'Chamois'],
  ['DECBC6', 'Sisal'],
  ['DEE5C0', 'Deco'],
  ['DEF5FF', 'Oyster Bay'],
  ['DF73FF', 'Heliotrope'],
  ['DFBE6F', 'Roti'],
  ['DFCD6F', 'Roti'],
  ['DFCFDB', 'Alto'],
  ['DFECDA', 'Mint'],
  ['DFFF00', 'Chartreuse Yellow'],
  ['E03C31', 'Vermillion'],
  ['E0B0FF', 'Mauve'],
  ['E0B974', 'Roti'],
  ['E0C095', 'Cashmere'],
  ['E0D8E8', 'Lavender Gray'],
  ['E0DFDB', 'Alto'],
  ['E0E4CC', 'Celery'],
  ['E0E6F4', 'Alice Blue'],
  ['E0EEE8', 'Mint'],
  ['E0FFFF', 'Light Cyan'],
  ['E16865', 'Froly'],
  ['E1A95F', 'Earth Yellow'],
  ['E1AD01', 'Gold'],
  ['E1C16E', 'Roti'],
  ['E1DACB', 'Sisal'],
  ['E1E6D6', 'Deco'],
  ['E1E6E6', 'Alto'],
  ['E1EAD4', 'Deco'],
  ['E1F6E8', 'Mint'],
  ['E25098', 'Orchid Pink'],
  ['E25822', 'Flame'],
  ['E2725B', 'Terra Cotta'],
  ['E28913', 'Saffron'],
  ['E295C3', 'Lily'],
  ['E2D8ED', 'Lavender Gray'],
  ['E2EBED', 'Alto'],
  ['E2F3EC', 'Mint'],
  ['E30022', 'Red'],
  ['E32636', 'Alizarin Crimson'],
  ['E34234', 'Vermillion'],
  ['E3BEBE', 'Quicksand'],
  ['E3D4D6', 'Pearl Lavender'],
  ['E3F5E1', 'Mint'],
  ['E3F988', 'Honeysuckle'],
  ['E47833', 'Tangerine'],
  ['E4A0A4', 'Pale English Rose'],
  ['E4C2D5', 'Thistle'],
  ['E4CFD5', 'Pearl Lavender'],
  ['E4D1C0', 'Pearl Bush'],
  ['E4D422', 'Bird Flower'],
  ['E4D5B7', 'Pearl Bush'],
  ['E4D69B', 'Roti'],
  ['E4E0D8', 'Blanc'],
  ['E4F6EB', 'Mint'],
  ['E52B50', 'Amaranth'],
  ['E5841B', 'Tangerine'],
  ['E5A97F', 'Cashmere'],
  ['E5AA70', 'Pale Ochre'],
  ['E5B73B', 'Gold'],
  ['E5C5AA', 'Pearl Bush'],
  ['E5CCC9', 'Pearl Lavender'],
  ['E5D7BD', 'Pearl Bush'],
  ['E5D8AF', 'Roti'],
  ['E5E0E1', 'Alto'],
  ['E5E5E5', 'Alto'],
  ['E5E7E9', 'Mercury'],
  ['E5F9F6', 'Foam'],
  ['E64078', 'Magenta'],
  ['E6B800', 'Selective Yellow'],
  ['E6BEA5', 'Pearl Bush'],
  ['E6BE8A', 'Gold Sand'],
  ['E6D7B9', 'Pearl Bush'],
  ['E6E200', 'Bird Flower'],
  ['E6E4D4', 'Blanc'],
  ['E6E6FA', 'Lavender'],
  ['E6F2EA', 'Mint'],
  ['E6F8F3', 'Foam'],
  ['E6FFE9', 'Honeydew'],
  ['E73B3F', 'Alizarin'],
  ['E79F8C', 'Copper'],
  ['E79FC4', 'Orchid Pink'],
  ['E7BCB4', 'Quicksand'],
  ['E7BF05', 'Gold'],
  ['E7CD8C', 'Roti'],
  ['E7ECE2', 'Blanc'],
  ['E7F1ED', 'Mint'],
  ['E7F5FE', 'Hawkes Blue'],
  ['E7F8FF', 'Oyster Bay'],
  ['E84D60', 'Alizarin'],
  ['E88E5A', 'Tangerine'],
  ['E896A8', 'Orchid Pink'],
  ['E8B9B3', 'Quicksand'],
  ['E8E0D5', 'Blanc'],
  ['E8E6CF', 'Blanc'],
  ['E8EBE0', 'Blanc'],
  ['E8F1D4', 'Pear'],
  ['E8F2EB', 'Mint'],
  ['E8F5E9', 'Honeydew'],
  ['E93F33', 'Alizarin'],
  ['E96E00', 'Tangerine'],
  ['E97451', 'Burnt Sienna'],
  ['E9967A', 'Dark Salmon'],
  ['E9CECD', 'Pearl Lavender'],
  ['E9D66B', 'Roti'],
  ['E9D7AB', 'Pearl Bush'],
  ['E9E3E3', 'Alto'],
  ['E9E5CE', 'Blanc'],
  ['E9ECEF', 'Alto'],
  ['E9F8ED', 'Honeydew'],
  ['EA1234', 'Red'],
  ['EA7E5D', 'Burnt Sienna'],
  ['EA88A8', 'Orchid Pink'],
  ['EAB33B', 'Gold'],
  ['EACB1E', 'Gold'],
  ['EAD98B', 'Flax'],
  ['EAE3CD', 'Blanc'],
  ['EAE8D4', 'Blanc'],
  ['EAEDED', 'Alto'],
  ['EAF0F5', 'Mercury'],
  ['EAF6EE', 'Honeydew'],
  ['EAF6FF', 'Hawkes Blue'],
  ['EB9E9F', 'Rose'],
  ['EBC2AF', 'Apricot'],
  ['EBDED9', 'Pearl Lavender'],
  ['EBECEF', 'Mercury'],
  ['EC5800', 'Persimmon'],
  ['ECC54E', 'Gold'],
  ['ECEBBD', 'Pale Olive'],
  ['ECE7E4', 'Mercury'],
  ['ECE9DB', 'Blanc'],
  ['ECEBCE', 'Mint Julep'],
  ['ECF245', 'Yellow Green'],
  ['ECFFDC', 'Honeydew'],
  ['ED0A3F', 'Red'],
  ['ED1C24', 'Red'],
  ['ED2939', 'Imperial Red'],
  ['ED7A1C', 'Tangerine'],
  ['EDB381', 'Gold Sand'],
  ['EDBC64', 'Gold'],
  ['EDC9AF', 'Desert Sand'],
  ['EDCDAB', 'Desert Sand'],
  ['EDDCB1', 'Pearl Bush'],
  ['EDEA99', 'Deco'],
  ['EDEFE3', 'Mercury'],
  ['EDF6ED', 'Honeydew'],
  ['EE1293', 'Deep Pink'],
  ['EE204D', 'Red'],
  ['EE4B2B', 'Red Orange'],
  ['EE7600', 'Safety Orange'],
  ['EE7F2D', 'California'],
  ['EE82EE', 'Violet'],
  ['EE9A4D', 'Tan'],
  ['EEB4B4', 'Rose'],
  ['EEC1BE', 'Rose'],
  ['EECA97', 'Gold Sand'],
  ['EECD9A', 'Gold Sand'],
  ['EED9C4', 'Almond'],
  ['EEDC82', 'Flax'],
  ['EEDEDA', 'Pearl Lavender'],
  ['EEEEE0', 'Ivory'],
  ['EEEEF0', 'Mercury'],
  ['EEF0C8', 'Mint Julep'],
  ['EEF0F3', 'Mercury'],
  ['EEF3E2', 'Honeydew'],
  ['EF8E38', 'Tangerine'],
  ['EF9A53', 'Tangerine'],
  ['EFAF8C', 'Apricot'],
  ['EFB435', 'Gold'],
  ['EFC0C0', 'Rose'],
  ['EFD6DB', 'Pearl Lavender'],
  ['EFDFCC', 'Pearl Bush'],
  ['EFEBD8', 'Blanc'],
  ['EFEEF5', 'Mercury'],
  ['EFF2F3', 'Mercury'],
  ['F07427', 'Tangerine'],
  ['F0DC82', 'Buff'],
  ['F0E2EC', 'Lavender Blush'],
  ['F0E68C', 'Khaki'],
  ['F0E891', 'Flax'],
  ['F0EAD6', 'Eggshell'],
  ['F0EEFD', 'Lavender'],
  ['F0F0F0', 'White Smoke'],
  ['F0F8FF', 'Alice Blue'],
  ['F0FFF0', 'Honeydew'],
  ['F0FFFF', 'Azure'],
  ['F18200', 'Orange'],
  ['F19CBB', 'Amaranth Pink'],
  ['F1A7FE', 'Pale Magenta'],
  ['F1E9D2', 'Blanc'],
  ['F1E9FF', 'Lavender'],
  ['F1EADB', 'Blanc'],
  ['F1EBC0', 'Mint Julep'],
  ['F1EFE6', 'Blanc'],
  ['F1F1F1', 'White Smoke'],
  ['F1F7F2', 'Honeydew'],
  ['F2552A', 'Orange Red'],
  ['F2B4D6', 'Orchid Pink'],
  ['F2C3B2', 'Apricot'],
  ['F2C8ED', 'Pink Lace'],
  ['F2CDCA', 'Rose'],
  ['F2D2BD', 'Apricot'],
  ['F2E2CE', 'Pearl Bush'],
  ['F2E5DC', 'Pearl Lavender'],
  ['F2E6E6', 'Pearl Lavender'],
  ['F2EDDC', 'Blanc'],
  ['F2EECB', 'Mint Julep'],
  ['F2F0E6', 'Blanc'],
  ['F2F1F4', 'White Smoke'],
  ['F2F2F2', 'White Smoke'],
  ['F2F4F6', 'White Smoke'],
  ['F2FAFA', 'Mint'],
  ['F3AD16', 'Gold'],
  ['F3D69D', 'Gold Sand'],
  ['F3D9DF', 'Rose'],
  ['F3E0E2', 'Pearl Lavender'],
  ['F3E5AB', 'Jasmine'],
  ['F3E7BB', 'Colonial White'],
  ['F3E9E5', 'Pearl Lavender'],
  ['F3EDCF', 'Blanc'],
  ['F3F2F1', 'White Smoke'],
  ['F3F4F5', 'White Smoke'],
  ['F3FB62', 'Laser Lemon'],
  ['F400A1', 'Fashion Fuchsia'],
  ['F4A460', 'Sandy Brown'],
  ['F4C430', 'Saffron'],
  ['F4D81C', 'Broom'],
  ['F4E1C1', 'Pearl Bush'],
  ['F4E4C9', 'Pearl Bush'],
  ['F4E6DC', 'Pearl Bush'],
  ['F4EBD3', 'Pearl Bush'],
  ['F4EEDF', 'Pearl Bush'],
  ['F4F2EE', 'White Smoke'],
  ['F4F4F4', 'White Smoke'],
  ['F4F4F9', 'White Smoke'],
  ['F4F5F0', 'White Smoke'],
  ['F4F8FF', 'Zircon'],
  ['F5554A', 'Red Orange'],
  ['F56991', 'Hot Pink'],
  ['F5785A', 'Coral'],
  ['F5785A', 'Terra Cotta'],
  ['F57584', 'Rose'],
  ['F57A5B', 'Coral'],
  ['F5C85C', 'Gold'],
  ['F5C999', 'Gold Sand'],
  ['F5D5A0', 'Gold Sand'],
  ['F5DEB3', 'Wheat'],
  ['F5E1A4', 'Flax'],
  ['F5E5DC', 'Pearl Bush'],
  ['F5E7E2', 'Pearl Lavender'],
  ['F5EDEF', 'Pearl Lavender'],
  ['F5EEDC', 'Pearl Bush'],
  ['F5F0E7', 'Pearl Bush'],
  ['F5F5DC', 'Beige'],
  ['F5F5F0', 'White Smoke'],
  ['F5F5F5', 'White Smoke'],
  ['F5FFFA', 'Mint Cream'],
  ['F64A8A', 'French Rose'],
  ['F67019', 'Tangerine'],
  ['F6A4C9', 'Carnation Pink'],
  ['F6E9D7', 'Pearl Bush'],
  ['F6EABE', 'Champagne'],
  ['F6EDDB', 'Pearl Bush'],
  ['F6F0E6', 'Pearl Bush'],
  ['F6F3F3', 'White Smoke'],
  ['F6F6F6', 'White Smoke'],
  ['F6F7F7', 'White Smoke'],
  ['F6FFDC', 'Pear'],
  ['F7468A', 'French Rose'],
  ['F76087', 'French Rose'],
  ['F78FA7', 'Pink Sherbet'],
  ['F79B5E', 'Tangerine'],
  ['F7B668', 'Golden Fizz'],
  ['F7B7B4', 'Rose'],
  ['F7D7C4', 'Apricot'],
  ['F7E7CE', 'Champagne'],
  ['F7E98E', 'Flax'],
  ['F7F2E1', 'Pearl Bush'],
  ['F7F4E5', 'Pearl Bush'],
  ['F7F5E4', 'Pearl Bush'],
  ['F7F5FA', 'White'],
  ['F7F7F7', 'White Smoke'],
  ['F7F8F8', 'White'],
  ['F7FBE6', 'Pear'],
  ['F80000', 'Red'],
  ['F87117', 'Orange'],
  ['F88379', 'Coral Pink'],
  ['F89880', 'Melon'],
  ['F8B500', 'Selective Yellow'],
  ['F8B878', 'Rajah'],
  ['F8C3DF', 'Pink Lace'],
  ['F8D568', 'Golden Fizz'],
  ['F8DB9D', 'Gold Sand'],
  ['F8DD5C', 'Golden Fizz'],
  ['F8DE7E', 'Jasmine'],
  ['F8DFA1', 'Chalky'],
  ['F8E4BF', 'Champagne'],
  ['F8EAEC', 'Pearl Lavender'],
  ['F8EEE7', 'Pearl Bush'],
  ['F8F0E8', 'Pearl Bush'],
  ['F8F3F1', 'White Smoke'],
  ['F8F4F1', 'White Smoke'],
  ['F8F4FF', 'Lavender'],
  ['F8F6F1', 'White Smoke'],
  ['F8F7F9', 'White'],
  ['F8F7FC', 'White'],
  ['F8F8F8', 'White Smoke'],
  ['F8F8FF', 'Ghost White'],
  ['F8FAFA', 'White'],
  ['F91DA9', 'Hot Magenta'],
  ['F9350E', 'Red'],
  ['F94D00', 'Vermillion'],
  ['F98379', 'Coral'],
  ['F9A602', 'Gold'],
  ['F9A600', 'Goldenrod'],
  ['F9BF58', 'Golden Fizz'],
  ['F9D423', 'Cyber Yellow'],
  ['F9E0ED', 'Pink Lace'],
  ['F9E4BC', 'Champagne'],
  ['F9E663', 'Mustard'],
  ['F9E6F4', 'Pink Lace'],
  ['F9EAF3', 'Pink Lace'],
  ['F9EEEB', 'Pearl Lavender'],
  ['F9F0DA', 'Pearl Bush'],
  ['F9F2E7', 'Pearl Bush'],
  ['F9F4DC', 'Pearl Bush'],
  ['F9F7E4', 'Pearl Bush'],
  ['F9F8F5', 'White'],
  ['F9F8F7', 'White'],
  ['F9F9F9', 'White Smoke'],
  ['F9FBE7', 'Pear'],
  ['F9FBF2', 'White'],
  ['FA0072', 'Ruby'],
  ['FA7814', 'Orange'],
  ['FA8072', 'Salmon'],
  ['FA9D5A', 'Amber'],
  ['FAA76C', 'Rajah'],
  ['FAAFBA', 'Pink'],
  ['FAAFBE', 'Pink'],
  ['FAC205', 'Gold'],
  ['FAD6A5', 'Pale Gold'],
  ['FAD7A0', 'Pale Gold'],
  ['FAE199', 'Chalky'],
  ['FAE3D9', 'Peach'],
  ['FAE7B5', 'Banana Mania'],
  ['FAEBD7', 'Antique White'],
  ['FAECCC', 'Champagne'],
  ['FAEDF8', 'Lavender Blush'],
  ['FAF0BE', 'Beeswax'],
  ['FAF0DC', 'Pearl Bush'],
  ['FAF0E6', 'Linen'],
  ['FAF3D4', 'Pearl Bush'],
  ['FAF3E0', 'Pearl Bush'],
  ['FAF5F0', 'Pearl Bush'],
  ['FAF5F6', 'White'],
  ['FAF9D6', 'Mimosa'],
  ['FAF9F6', 'White'],
  ['FAFAD2', 'Light Goldenrod Yellow'],
  ['FAFAFA', 'White Smoke'],
  ['FAFDFF', 'White'],
  ['FB4F14', 'Orange Red'],
  ['FBA129', 'Saffron'],
  ['FBA4D6', 'Pale Magenta'],
  ['FBB917', 'Gold'],
  ['FBBF95', 'Rajah'],
  ['FBBFB2', 'Peach'],
  ['FBCCE7', 'Pink Lace'],
  ['FBCEB1', 'Apricot'],
  ['FBD7C1', 'Apricot'],
  ['FBE7B2', 'Pale Gold'],
  ['FBE870', 'Mustard'],
  ['FBEA8C', 'Mustard'],
  ['FBEAC5', 'Champagne'],
  ['FBEC5D', 'Mustard'],
  ['FBEDDB', 'Pearl Bush'],
  ['FBF0A2', 'Pale Gold'],
  ['FBF6EB', 'Pearl Bush'],
  ['FBF9F9', 'White'],
  ['FBFAF0', 'Pearl Bush'],
  ['FBFBFB', 'White'],
  ['FBFFE1', 'Rice Cake'],
  ['FC0FC0', 'Shocking Pink'],
  ['FC1501', 'Red'],
  ['FC5A8D', 'Hot Pink'],
  ['FC74FD', 'Pale Magenta'],
  ['FC80A5', 'Pink'],
  ['FC8EAC', 'Pink Sherbet'],
  ['FCA3B7', 'Pink'],
  ['FCAE1E', 'Saffron'],
  ['FCBDB8', 'Melon'],
  ['FCCB4D', 'Gold'],
  ['FCDA98', 'Pale Gold'],
  ['FCDCDF', 'Pink'],
  ['FCE053', 'Mustard'],
  ['FCE883', 'Canary'],
  ['FCEEF5', 'Lavender Blush'],
  ['FCEFE8', 'Linen'],
  ['FCF4D0', 'Cream'],
  ['FCF4DC', 'Cream'],
  ['FCF8DB', 'Cream'],
  ['FCF9F1', 'White'],
  ['FCFAF7', 'White'],
  ['FCFBF3', 'White'],
  ['FCFC81', 'Canary'],
  ['FCFEDA', 'Cream'],
  ['FCFFE7', 'Cream'],
  ['FCFFF9', 'White'],
  ['FD0E35', 'Scarlet'],
  ['FD3C99', 'Magenta'],
  ['FD3F92', 'Brilliant Rose'],
  ['FD4C7E', 'Strawberry'],
  ['FD4659', 'Coral Red'],
  ['FD5240', 'Red Orange'],
  ['FD5B78', 'Wild Watermelon'],
  ['FD6C9E', 'Hot Pink'],
  ['FD7B33', 'Orange'],
  ['FD8D49', 'Tangerine'],
  ['FD9FA2', 'Sweet Pink'],
  ['FDA50F', 'Amber'],
  ['FDAA48', 'Yellow Orange'],
  ['FDB515', 'Amber'],
  ['FDB8C8', 'Carnation Pink'],
  ['FDBA63', 'Butterscotch'],
  ['FDBB52', 'Selective Yellow'],
  ['FDC4BD', 'Sweet Pink'],
  ['FDD0A2', 'Peach'],
  ['FDD5B1', 'Peach'],
  ['FDE1DC', 'Peach'],
  ['FDE4BF', 'Peach'],
  ['FDECC8', 'Champagne'],
  ['FDF0D5', 'Cream'],
  ['FDF4E3', 'Cream'],
  ['FDF5E6', 'Old Lace'],
  ['FDF6E3', 'Cream'],
  ['FDF7AD', 'Canary'],
  ['FDFCDC', 'Cream'],
  ['FDFD96', 'Canary'],
  ['FDFDF0', 'Cream'],
  ['FDFDFE', 'White'],
  ['FDFEFF', 'White'],
  ['FDFF52', 'Lemon Yellow'],
  ['FE0000', 'Red'],
  ['FE0002', 'Red'],
  ['FE2712', 'Red'],
  ['FE28A2', 'Magenta'],
  ['FE4365', 'Coral Red'],
  ['FE4C40', 'Coral Red'],
  ['FE4EDA', 'Hot Pink'],
  ['FE5A1D', 'Orange Red'],
  ['FE6F5E', 'Bittersweet'],
  ['FE7F9C', 'Begonia Pink'],
  ['FE840E', 'Orange'],
  ['FEA3AA', 'Sweet Pink'],
  ['FEAEC9', 'Pink'],
  ['FEBAAD', 'Melon'],
  ['FEC09F', 'Apricot'],
  ['FECACA', 'Melon'],
  ['FECBCD', 'Sweet Pink'],
  ['FED33C', 'Sunglow'],
  ['FEDBB7', 'Peach'],
  ['FEDC56', 'Mustard'],
  ['FEE08B', 'Pale Gold'],
  ['FEE12B', 'Cyber Yellow'],
  ['FEE5AC', 'Pale Gold'],
  ['FEEB77', 'Canary'],
  ['FEECC7', 'Peach'],
  ['FEEFCE', 'Peach'],
  ['FEF0C9', 'Peach'],
  ['FEF200', 'Yellow'],
  ['FEF2C7', 'Peach'],
  ['FEF3D8', 'Peach'],
  ['FEF4CC', 'Peach'],
  ['FEF5EB', 'Linen'],
  ['FEF5F1', 'Linen'],
  ['FEF6E9', 'Peach'],
  ['FEF8E2', 'Cream'],
  ['FEF9E3', 'Cream'],
  ['FEFCED', 'Cream'],
  ['FEFCFF', 'White'],
  ['FEFDFA', 'White'],
  ['FF0000', 'Red'],
  ['FF003F', 'Scarlet'],
  ['FF004F', 'Red'],
  ['FF0080', 'Magenta'],
  ['FF00FF', 'Magenta'],
  ['FF0800', 'Candy Apple Red'],
  ['FF1493', 'Deep Pink'],
  ['FF2052', 'Red'],
  ['FF2400', 'Scarlet'],
  ['FF3333', 'Red Orange'],
  ['FF3366', 'Cerise'],
  ['FF355E', 'Radical Red'],
  ['FF3800', 'Orange Red'],
  ['FF3855', 'Sizzling Red'],
  ['FF4040', 'Coral Red'],
  ['FF4500', 'Orange Red'],
  ['FF4681', 'Strawberry'],
  ['FF47CA', 'Magenta'],
  ['FF4D00', 'Orange'],
  ['FF5349', 'Red Orange'],
  ['FF5470', 'Wild Watermelon'],
  ['FF5722', 'Deep Orange'],
  ['FF6347', 'Tomato'],
  ['FF6600', 'Orange'],
  ['FF6666', 'Bittersweet'],
  ['FF6700', 'Safety Orange'],
  ['FF681F', 'Orange'],
  ['FF69B4', 'Hot Pink'],
  ['FF6B53', 'Outrageous Orange'],
  ['FF6D3A', 'Orange'],
  ['FF6E4A', 'Orange'],
  ['FF6F61', 'Living Coral'],
  ['FF6FFF', 'Ultra Pink'],
  ['FF7034', 'Burning Orange'],
  ['FF7417', 'Orange'],
  ['FF7518', 'Pumpkin'],
  ['FF7538', 'Orange'],
  ['FF757F', 'Begonia Pink'],
  ['FF7681', 'Wild Watermelon'],
  ['FF7800', 'Safety Orange'],
  ['FF78D7', 'Pink Flamingo'],
  ['FF79BC', 'Pink'],
  ['FF7A00', 'Orange'],
  ['FF7C2B', 'Orange'],
  ['FF7E00', 'Orange'],
  ['FF7F00', 'Orange'],
  ['FF7F24', 'Orange'],
  ['FF7F50', 'Coral'],
  ['FF8000', 'Orange'],
  ['FF8243', 'Mango Tango'],
  ['FF851B', 'Orange'],
  ['FF85CF', 'Pink Sherbet'],
  ['FF878D', 'Wild Watermelon'],
  ['FF8911', 'Orange'],
  ['FF8C00', 'Dark Orange'],
  ['FF8C69', 'Salmon'],
  ['FF9100', 'Vivid Orange'],
  ['FF91A4', 'Salmon Pink'],
  ['FF91AF', 'Baker Miller Pink'],
  ['FF9380', 'Melon'],
  ['FF9500', 'Orange'],
  ['FF9505', 'Yellow Orange'],
  ['FF9800', 'Orange'],
  ['FF9900', 'Orange'],
  ['FF9933', 'Deep Saffron'],
  ['FF9966', 'Atomic Tangerine'],
  ['FF9980', 'Peach'],
  ['FF9999', 'Melon'],
  ['FF9A8B', 'Melon'],
  ['FF9A8C', 'Salmon'],
  ['FF9DA4', 'Sweet Pink'],
  ['FF9E2A', 'Orange'],
  ['FF9EB5', 'Pink'],
  ['FF9F00', 'Orange'],
  ['FFA000', 'Orange'],
  ['FFA07A', 'Light Salmon'],
  ['FFA000', 'Orange'],
  ['FFA089', 'Salmon'],
  ['FFA300', 'Tangerine'],
  ['FFA343', 'Saffron'],
  ['FFA420', 'Orange'],
  ['FFA500', 'Orange'],
  ['FFA600', 'Orange'],
  ['FFA62F', 'Yellow Orange'],
  ['FFA700', 'Orange'],
  ['FFA812', 'Yellow Orange'],
  ['FFAA1D', 'Bright Yellow'],
  ['FFAE42', 'Yellow Orange'],
  ['FFAF00', 'UCLA Gold'],
  ['FFB000', 'Selective Yellow'],
  ['FFB02E', 'Yellow Orange'],
  ['FFB200', 'Selective Yellow'],
  ['FFB347', 'Pastel Orange'],
  ['FFB366', 'Rajah'],
  ['FFB3DE', 'Lavender Pink'],
  ['FFB6C1', 'Light Pink'],
  ['FFB7C5', 'Cherry Blossom Pink'],
  ['FFB7D5', 'Cotton Candy'],
  ['FFB90F', 'Yellow'],
  ['FFBA00', 'Selective Yellow'],
  ['FFBB00', 'Selective Yellow'],
  ['FFBD00', 'Golden Yellow'],
  ['FFBDBD', 'Light Pink'],
  ['FFBF00', 'Amber'],
  ['FFC000', 'Amber'],
  ['FFC0A8', 'Melon'],
  ['FFC0CB', 'Pink'],
  ['FFC125', 'Goldenrod'],
  ['FFC200', 'Golden Yellow'],
  ['FFC3C0', 'Sweet Pink'],
  ['FFC40C', 'Tangerine Yellow'],
  ['FFC67D', 'Rajah'],
  ['FFC800', 'Golden Yellow'],
  ['FFCAD4', 'Pink'],
  ['FFCB99', 'Peach Puff'],
  ['FFCC00', 'Tangerine Yellow'],
  ['FFCC33', 'Sunglow'],
  ['FFCD00', 'Golden Yellow'],
  ['FFCE54', 'Golden Fizz'],
  ['FFD1D1', 'Misty Rose'],
  ['FFD300', 'Cyber Yellow'],
  ['FFD324', 'Golden Yellow'],
  ['FFD59A', 'Navajo White'],
  ['FFD700', 'Gold'],
  ['FFD800', 'School Bus Yellow'],
  ['FFDAB9', 'Peach Puff'],
  ['FFDB00', 'Cyber Yellow'],
  ['FFDBE5', 'Lavender Blush'],
  ['FFDCD5', 'Peach'],
  ['FFDDF4', 'Pink Lace'],
  ['FFDE00', 'Cyber Yellow'],
  ['FFDEAD', 'Navajo White'],
  ['FFDF00', 'Golden Yellow'],
  ['FFDF22', 'Golden Yellow'],
  ['FFE135', 'Banana Yellow'],
  ['FFE180', 'Rajah'],
  ['FFE28A', 'Vis Vis'],
  ['FFE333', 'Sunglow'],
  ['FFE384', 'Sunset'],
  ['FFE4B2', 'Caramel'],
  ['FFE4B5', 'Moccasin'],
  ['FFE4C4', 'Bisque'],
  ['FFE4E1', 'Misty Rose'],
  ['FFE4E4', 'Misty Rose'],
  ['FFE553', 'Mustard'],
  ['FFE5B4', 'Peach'],
  ['FFE6A7', 'Buttermilk'],
  ['FFE600', 'Cadmium Yellow'],
  ['FFE66D', 'Mustard'],
  ['FFE6FF', 'Lavender Blush'],
  ['FFE7BA', 'Navajo White'],
  ['FFE8C8', 'Champagne'],
  ['FFE8D6', 'Champagne'],
  ['FFEB00', 'Cadmium Yellow'],
  ['FFEBB8', 'Buttermilk'],
  ['FFEBC6', 'Buttermilk'],
  ['FFEBCD', 'Blanched Almond'],
  ['FFEBEB', 'Misty Rose'],
  ['FFEC8B', 'Light Goldenrod'],
  ['FFED00', 'Cadmium Yellow'],
  ['FFEDBC', 'Buttermilk'],
  ['FFEEBC', 'Buttermilk'],
  ['FFEEDD', 'Seashell'],
  ['FFEF00', 'Canary Yellow'],
  ['FFEFC1', 'Buttermilk'],
  ['FFF0D4', 'Champagne'],
  ['FFF0DB', 'Champagne'],
  ['FFF0F5', 'Lavender Blush'],
  ['FFF2BA', 'Buttermilk'],
  ['FFF2C8', 'Buttermilk'],
  ['FFF2CC', 'Buttermilk'],
  ['FFF2D6', 'Champagne'],
  ['FFF2E2', 'Champagne'],
  ['FFF380', 'Pastel Yellow'],
  ['FFF3D8', 'Champagne'],
  ['FFF3E1', 'Champagne'],
  ['FFF4DD', 'Champagne'],
  ['FFF4E0', 'Champagne'],
  ['FFF4F3', 'Seashell'],
  ['FFF5BE', 'Buttermilk'],
  ['FFF5C3', 'Cream'],
  ['FFF5D7', 'Champagne'],
  ['FFF5E1', 'Lemon Chiffon'],
  ['FFF5EE', 'Seashell'],
  ['FFF5F5', 'Snow'],
  ['FFF5F7', 'Snow'],
  ['FFF6D5', 'Buttermilk'],
  ['FFF6E5', 'Cornsilk'],
  ['FFF7D4', 'Cream'],
  ['FFF7E5', 'Champagne'],
  ['FFF8D1', 'Cream'],
  ['FFF8DC', 'Cornsilk'],
  ['FFF8E7', 'Cornsilk'],
  ['FFF9E3', 'Cream'],
  ['FFFACD', 'Lemon Chiffon'],
  ['FFFAF0', 'Floral White'],
  ['FFFAFC', 'Snow'],
  ['FFFAF7', 'Snow'],
  ['FFFBF0', 'Floral White'],
  ['FFFBF9', 'Snow'],
  ['FFFC00', 'Yellow'],
  ['FFFC99', 'Canary'],
  ['FFFCC4', 'Cream'],
  ['FFFDD0', 'Cream'],
  ['FFFE00', 'Yellow'],
  ['FFFEF0', 'Ivory'],
  ['FFFEF6', 'Ivory'],
  ['FFFF00', 'Yellow'],
  ['FFFF31', 'Daffodil'],
  ['FFFF66', 'Laser Lemon'],
  ['FFFF99', 'Canary'],
  ['FFFFB5', 'Cream'],
  ['FFFFCC', 'Cream'],
  ['FFFFE0', 'Light Yellow'],
  ['FFFFF0', 'Ivory'],
  ['FFFFF5', 'Ivory'],
  ['FFFFFF', 'White'],
]

// Convert to Map for faster lookup
const colorNamesMap = new Map(colorNamesData.map(([hex, name]) => [hex.toLowerCase(), name]))

// Name That Color algorithm - find closest color name
function getColorName(hex) {
  hex = hex.replace('#', '').toLowerCase()

  // Expand 3-digit hex to 6-digit
  if (hex.length === 3) {
    hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2]
  }

  // Exact match
  if (colorNamesMap.has(hex)) {
    return colorNamesMap.get(hex)
  }

  // Find closest color using LAB color space approximation
  const rgb = hexToRGB(`#${hex}`)
  let minDistance = Infinity
  let closestName = hex

  for (const [colorHex, name] of colorNamesData) {
    const colorRgb = hexToRGB(`#${colorHex}`)

    // Weighted Euclidean distance (approximates perceptual difference)
    const rMean = (rgb.r + colorRgb.r) / 2
    const dR = rgb.r - colorRgb.r
    const dG = rgb.g - colorRgb.g
    const dB = rgb.b - colorRgb.b

    // Redmean color distance formula
    const distance = Math.sqrt(
      (2 + rMean / 256) * dR * dR + 4 * dG * dG + (2 + (255 - rMean) / 256) * dB * dB
    )

    if (distance < minDistance) {
      minDistance = distance
      closestName = name
    }
  }

  return closestName
}

// Event Listeners
// Brightness direction: 'toggled' on #toggleBtn means darken (read by URL state)
function setBrightnessMode(mode) {
  const darken = mode === 'darken'
  toggleBtn.classList.toggle('toggled', darken)
  lightenText.classList.toggle('unselected', darken)
  darkenText.classList.toggle('unselected', !darken)
  lightenText.setAttribute('aria-pressed', String(!darken))
  darkenText.setAttribute('aria-pressed', String(darken))
  updateOutputColor()
}

lightenText.addEventListener('click', () => setBrightnessMode('lighten'))
darkenText.addEventListener('click', () => setBrightnessMode('darken'))

// Add event listeners for preset colors
// A new starting point (preset, eyedropper) gets a fresh palette built around it
function startFromColor(color) {
  hexInput.value = color
  colorPicker.value = color
  updateInputColor(color)
  resetSliders() // Reset sliders to default positions
  updateOutputColor()
  addToHistory(color)
  displayColorScheme(generateDefaultPalette(color))
  setActiveScheme(null)
  pushUndoState()
}

document.querySelectorAll('.preset-color').forEach((btn) => {
  btn.addEventListener('click', () => startFromColor(btn.getAttribute('data-color')))
})

hexInput.addEventListener('keyup', (e) => {
  const hex = hexInput.value

  // Add # if it's missing
  if (hex.length > 0 && !hex.startsWith('#')) {
    hexInput.value = `#${hex}`
  }

  // Auto-apply if Enter is pressed
  if (e.key === 'Enter' && isValidHex(hexInput.value)) {
    applyColor()
  }

  // Clear a previous error as soon as the value becomes valid
  if (isValidHex(hexInput.value)) setHexError('')
})

applyButton.addEventListener('click', applyColor)

// ==========================================
// UNDO/REDO SYSTEM
// ==========================================
function captureUndoState() {
  const state = {
    hex: currentColor.hex,
    brightness: parseInt(slider.value, 10),
    saturation: parseInt(saturationSlider.value, 10),
    hue: parseInt(hueSlider.value, 10),
    isDarken: toggleBtn.classList.contains('toggled'),
    // The palette is part of the work, so Undo after Shuffle brings it back too
    palette: getPaletteHexes(),
    locks: paletteLocks.slice(),
  }
  return state
}

function pushUndoState() {
  if (isUndoRedoAction) return
  const state = captureUndoState()
  // Trim any future states if we're not at the end
  if (undoPointer < undoStack.length - 1) {
    undoStack.splice(undoPointer + 1)
  }
  undoStack.push(state)
  // Enforce max history
  if (undoStack.length > MAX_UNDO_HISTORY) {
    undoStack.shift()
  }
  undoPointer = undoStack.length - 1
  updateUndoRedoButtons()
}

function restoreUndoState(state) {
  isUndoRedoAction = true

  // Restore hex color
  updateInputColor(state.hex)

  // Restore slider values
  slider.value = state.brightness
  sliderText.textContent = `Brightness: ${state.brightness}%`
  saturationSlider.value = state.saturation
  saturationText.textContent = `Saturation: ${state.saturation}%`
  hueSlider.value = state.hue
  hueText.textContent = `Hue: ${state.hue}\u00B0`

  // Restore toggle state
  if (state.isDarken && !toggleBtn.classList.contains('toggled')) {
    toggleBtn.classList.add('toggled')
    lightenText.classList.add('unselected')
    darkenText.classList.remove('unselected')
  } else if (!state.isDarken && toggleBtn.classList.contains('toggled')) {
    toggleBtn.classList.remove('toggled')
    lightenText.classList.remove('unselected')
    darkenText.classList.add('unselected')
  }

  lightenText.setAttribute('aria-pressed', String(!state.isDarken))
  darkenText.setAttribute('aria-pressed', String(state.isDarken))

  updateOutputColor()
  if (state.palette?.length) displayColorScheme(state.palette, state.locks, { animate: false })
  else markBaseBand()
  isUndoRedoAction = false
  updateUndoRedoButtons()
}

function undo() {
  if (undoPointer <= 0) return
  undoPointer--
  restoreUndoState(undoStack[undoPointer])
  showToast('Undo')
}

function redo() {
  if (undoPointer >= undoStack.length - 1) return
  undoPointer++
  restoreUndoState(undoStack[undoPointer])
  showToast('Redo')
}

function updateUndoRedoButtons() {
  const undoBtn = document.getElementById('undoBtn')
  const redoBtn = document.getElementById('redoBtn')
  if (undoBtn) undoBtn.disabled = undoPointer <= 0
  if (redoBtn) redoBtn.disabled = undoPointer >= undoStack.length - 1
}

function applyColor() {
  const hex = hexInput.value

  if (!isValidHex(hex)) {
    setHexError('Enter a hex color like #3a5a9b or #fa0.')
    return
  }

  const normalized = normalizeHex(hex)

  setHexError('')
  updateInputColor(normalized)
  updateOutputColor()
  addToHistory(normalized)
  // Rebuild the bands around the new base. Without this the hex, URL color= and
  // preview dot changed but the bands (and p= in the URL) kept the old palette.
  // Keep the current size and any locked bands, like Shuffle does.
  const previous = getPaletteHexes()
  const fitted = resizePalette(generateDefaultPalette(normalized), previous.length || 5, 2)
  const locks = fitted.colors.map((_, i) => Boolean(paletteLocks[i]))
  displayColorScheme(keepLockedBands(fitted.colors, previous, locks), locks)
  setActiveScheme(null)
  markBaseBand()
  pushUndoState()
  updateURL()
}

// Inline, screen-reader-announced validation for the hex field
function setHexError(message) {
  const errorEl = document.getElementById('hexError')
  hexInput.setAttribute('aria-invalid', message ? 'true' : 'false')
  if (!errorEl) return
  errorEl.textContent = message
  errorEl.hidden = !message
}

// Reset sliders to default positions
function resetSliders() {
  // Set more moderate default values
  slider.value = 0 // Start unmodified; 20% lighten turned light bases pure white
  saturationSlider.value = 0 // Keep same saturation
  hueSlider.value = 0 // Keep same hue

  // Update slider labels
  sliderText.textContent = `Brightness: ${slider.value}%`
  saturationText.textContent = `Saturation: ${saturationSlider.value}%`
  hueText.textContent = `Hue: ${hueSlider.value}°`

  // Make sure the toggle is set to lighten by default
  toggleBtn.classList.remove('toggled')
  lightenText.classList.remove('unselected')
  darkenText.classList.add('unselected')
  lightenText.setAttribute('aria-pressed', 'true')
  darkenText.setAttribute('aria-pressed', 'false')
}

// Update slider event listeners to use immediate feedback
slider.addEventListener('input', () => {
  const value = slider.value
  sliderText.textContent = `Brightness: ${value}%`
  updateOutputColor()
})

saturationSlider.addEventListener('input', () => {
  const value = saturationSlider.value
  saturationText.textContent = `Saturation: ${value}%`
  updateOutputColor()
})

hueSlider.addEventListener('input', () => {
  const value = hueSlider.value
  hueText.textContent = `Hue: ${value}°`
  updateOutputColor()
})

// Push undo state when sliders are released
slider.addEventListener('change', () => pushUndoState())
saturationSlider.addEventListener('change', () => pushUndoState())
hueSlider.addEventListener('change', () => pushUndoState())

copyButton.addEventListener('click', () => {
  copyToClipboard(alteredColorHex.textContent, 'Copied', copyButton)
})

// Color Conversion Functions
function hexToRGB(hex) {
  // Remove the # if present
  hex = hex.replace('#', '')

  // Handle both short and long form hex codes
  if (hex.length === 3) {
    hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2]
  }

  const r = parseInt(hex.substring(0, 2), 16)
  const g = parseInt(hex.substring(2, 4), 16)
  const b = parseInt(hex.substring(4, 6), 16)

  return { r, g, b }
}

function convertRGBToHex(r, g, b) {
  const toHex = (n) => {
    const hex = n.toString(16)
    return hex.length === 1 ? `0${hex}` : hex
  }
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

// Convert CSS rgb() string to hex
function rgbToHex(rgbString) {
  // Handle both "rgb(r, g, b)" format and already hex format
  if (rgbString.startsWith('#')) {
    return rgbString
  }

  const match = rgbString.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/)
  if (match) {
    const r = parseInt(match[1], 10)
    const g = parseInt(match[2], 10)
    const b = parseInt(match[3], 10)
    return convertRGBToHex(r, g, b)
  }
  return rgbString
}

// Convert hex to RGB object (for JSON export compatibility)
function convertHexToRGB(hex) {
  const rgb = hexToRGB(hex)
  return { r: rgb.r, g: rgb.g, b: rgb.b }
}

function rgbToHSL(r, g, b) {
  r /= 255
  g /= 255
  b /= 255

  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  let h,
    s,
    l = (max + min) / 2

  if (max === min) {
    h = s = 0
  } else {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)

    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0)
        break
      case g:
        h = (b - r) / d + 2
        break
      case b:
        h = (r - g) / d + 4
        break
    }
    h /= 6
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  }
}

function hslToRGB(h, s, l) {
  // Normalize values
  h = ((h % 360) + 360) % 360 // Ensure h is between 0 and 360
  s = Math.min(100, Math.max(0, s)) / 100 // Convert to decimal and clamp between 0 and 1
  l = Math.min(100, Math.max(0, l)) / 100 // Convert to decimal and clamp between 0 and 1

  let r, g, b

  if (s === 0) {
    // Achromatic (gray)
    r = g = b = l
  } else {
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s
    const p = 2 * l - q

    const hueToRGB = (p, q, t) => {
      if (t < 0) t += 1
      if (t > 1) t -= 1
      if (t < 1 / 6) return p + (q - p) * 6 * t
      if (t < 1 / 2) return q
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6
      return p
    }

    const h1 = h / 360 // Convert hue to decimal
    r = hueToRGB(p, q, h1 + 1 / 3)
    g = hueToRGB(p, q, h1)
    b = hueToRGB(p, q, h1 - 1 / 3)
  }

  // Convert to 0-255 range and round
  return {
    r: Math.round(r * 255),
    g: Math.round(g * 255),
    b: Math.round(b * 255),
  }
}

// OKLCH Color Conversion Functions (using culori)
function hexToOklch(hex) {
  const color = parse(hex)
  if (!color) return { l: 0, c: 0, h: 0 }
  const oklchColor = toOklch(color)
  return {
    l: oklchColor.l || 0,
    c: oklchColor.c || 0,
    h: oklchColor.h || 0,
  }
}

function oklchToHex(l, c, h) {
  // Clamp chroma to ensure the color is displayable in sRGB
  const color = clampChroma({ mode: 'oklch', l, c, h }, 'oklch')
  return formatHex(color) || '#000000'
}

function formatOklchString(oklchObj) {
  const l = (oklchObj.l * 100).toFixed(1)
  const c = oklchObj.c.toFixed(3)
  const h = (oklchObj.h || 0).toFixed(1)
  return `oklch(${l}% ${c} ${h})`
}

// OKLCH-based color manipulation (perceptually uniform)
function alterLightnessOklch(oklchColor, percentage, mode = 'lighten') {
  let newL = oklchColor.l
  if (mode === 'lighten') {
    newL = Math.min(1, oklchColor.l + percentage / 100)
  } else {
    newL = Math.max(0, oklchColor.l - percentage / 100)
  }
  return { l: newL, c: oklchColor.c, h: oklchColor.h }
}

function alterChromaOklch(oklchColor, percentage) {
  // Chroma typically ranges from 0 to ~0.4 for most colors
  const delta = percentage / 250 // Scale percentage to reasonable chroma change
  const newC = Math.max(0, Math.min(0.4, oklchColor.c + delta))
  return { l: oklchColor.l, c: newC, h: oklchColor.h }
}

function alterHueOklch(oklchColor, degrees) {
  const newH = ((oklchColor.h || 0) + degrees) % 360
  return { l: oklchColor.l, c: oklchColor.c, h: newH < 0 ? newH + 360 : newH }
}

// Generate a color ramp using OKLCH interpolation (perceptually uniform)
function _generateColorRampOklch(startHex, endHex, steps = 5) {
  const start = parse(startHex)
  const end = parse(endHex)
  if (!start || !end) return [startHex, endHex]

  // Use culori's interpolate in OKLCH space for smooth transitions
  const scale = interpolate([start, end], 'oklch')
  const colors = []

  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1)
    const color = scale(t)
    colors.push(formatHex(clampChroma(color, 'oklch')) || '#000000')
  }

  return colors
}

// Generate tints (lighter versions) of a color using OKLCH
function _generateTints(hex, count = 5) {
  const oklchColor = hexToOklch(hex)
  const tints = []

  for (let i = 0; i < count; i++) {
    const t = (i + 1) / (count + 1)
    const newL = oklchColor.l + (1 - oklchColor.l) * t
    tints.push(oklchToHex(newL, oklchColor.c * (1 - t * 0.5), oklchColor.h))
  }

  return tints
}

// Generate shades (darker versions) of a color using OKLCH
function _generateShades(hex, count = 5) {
  const oklchColor = hexToOklch(hex)
  const shades = []

  for (let i = 0; i < count; i++) {
    const t = (i + 1) / (count + 1)
    const newL = oklchColor.l * (1 - t)
    shades.push(oklchToHex(newL, oklchColor.c, oklchColor.h))
  }

  return shades
}

// Color Manipulation Functions
function _alterBrightness(rgb, percentage) {
  const factor = 1 + percentage / 100
  return {
    r: Math.min(255, Math.max(0, Math.round(rgb.r * factor))),
    g: Math.min(255, Math.max(0, Math.round(rgb.g * factor))),
    b: Math.min(255, Math.max(0, Math.round(rgb.b * factor))),
  }
}

function _alterSaturation(hsl, percentage) {
  const newSaturation = Math.min(100, Math.max(0, hsl.s + percentage))
  return {
    h: hsl.h,
    s: newSaturation,
    l: hsl.l,
  }
}

function _alterHue(hsl, amount) {
  return {
    h: (((hsl.h + amount) % 360) + 360) % 360, // Ensure hue stays between 0-360
    s: hsl.s,
    l: hsl.l,
  }
}

// Color Scheme Functions - Using OKLCH for perceptually uniform color harmony
// OKLCH hue rotation produces more visually consistent color schemes

function getComplementaryColorOklch(oklchColor) {
  const complementaryHue = ((oklchColor.h || 0) + 180) % 360
  return oklchToHex(oklchColor.l, oklchColor.c, complementaryHue)
}

function getAnalogousColorsOklch(oklchColor) {
  const hues = [((oklchColor.h || 0) - 30 + 360) % 360, ((oklchColor.h || 0) + 30) % 360]
  return hues.map((h) => oklchToHex(oklchColor.l, oklchColor.c, h))
}

function getTriadicColorsOklch(oklchColor) {
  const hues = [((oklchColor.h || 0) + 120) % 360, ((oklchColor.h || 0) + 240) % 360]
  return hues.map((h) => oklchToHex(oklchColor.l, oklchColor.c, h))
}

function getSplitComplementaryColorsOklch(oklchColor) {
  const hues = [((oklchColor.h || 0) + 150) % 360, ((oklchColor.h || 0) + 210) % 360]
  return hues.map((h) => oklchToHex(oklchColor.l, oklchColor.c, h))
}

function getSquareColorsOklch(oklchColor) {
  const hues = [
    ((oklchColor.h || 0) + 90) % 360,
    ((oklchColor.h || 0) + 180) % 360,
    ((oklchColor.h || 0) + 270) % 360,
  ]
  return hues.map((h) => oklchToHex(oklchColor.l, oklchColor.c, h))
}

function getCompoundColorsOklch(oklchColor) {
  const hues = [
    ((oklchColor.h || 0) + 30) % 360,
    ((oklchColor.h || 0) + 180) % 360,
    ((oklchColor.h || 0) + 210) % 360,
  ]
  return hues.map((h) => oklchToHex(oklchColor.l, oklchColor.c, h))
}

// Legacy HSL-based functions (kept for backwards compatibility)
function _getComplementaryColor(hsl) {
  const complementaryHue = (hsl.h + 180) % 360
  const rgb = hslToRGB(complementaryHue, hsl.s, hsl.l)
  return convertRGBToHex(rgb.r, rgb.g, rgb.b)
}

function _getAnalogousColors(hsl) {
  const hues = [(hsl.h - 30 + 360) % 360, (hsl.h + 30) % 360]
  return hues.map((h) => {
    const rgb = hslToRGB(h, hsl.s, hsl.l)
    return convertRGBToHex(rgb.r, rgb.g, rgb.b)
  })
}

function _getTriadicColors(hsl) {
  const hues = [(hsl.h + 120) % 360, (hsl.h + 240) % 360]
  return hues.map((h) => {
    const rgb = hslToRGB(h, hsl.s, hsl.l)
    return convertRGBToHex(rgb.r, rgb.g, rgb.b)
  })
}

// Split-complementary: base + two colors adjacent to the complement (150° and 210° from base)
function _getSplitComplementaryColors(hsl) {
  const hues = [(hsl.h + 150) % 360, (hsl.h + 210) % 360]
  return hues.map((h) => {
    const rgb = hslToRGB(h, hsl.s, hsl.l)
    return convertRGBToHex(rgb.r, rgb.g, rgb.b)
  })
}

// Square: four colors evenly spaced (90° apart)
function _getSquareColors(hsl) {
  const hues = [(hsl.h + 90) % 360, (hsl.h + 180) % 360, (hsl.h + 270) % 360]
  return hues.map((h) => {
    const rgb = hslToRGB(h, hsl.s, hsl.l)
    return convertRGBToHex(rgb.r, rgb.g, rgb.b)
  })
}

// Compound (double-complementary): two pairs of complementary colors (base, base+30, complement, complement+30)
function _getCompoundColors(hsl) {
  const hues = [(hsl.h + 30) % 360, (hsl.h + 180) % 360, (hsl.h + 210) % 360]
  return hues.map((h) => {
    const rgb = hslToRGB(h, hsl.s, hsl.l)
    return convertRGBToHex(rgb.r, rgb.g, rgb.b)
  })
}

// Palette state: the bands on the stage. Locked bands survive Shuffle.
let paletteLocks = []
// Palette editing and contrast grid state (declared early: displayColorScheme runs at startup)
let dragFromIndex = null
const bandEditor = {
  index: -1,
  startHex: null,
  wasBase: false,
  frame: 0,
  sourceHex: null,
  sourceKey: '',
}
const contrastGridState = { metric: 'wcag' }

// Text color for a band: same hue as the swatch, pushed to the far lightness end
// Picks whichever tinted ink (dark or light) gives the higher WCAG ratio, so small
// labels on mid-tone bands still clear 4.5:1
function getBandInkColor(hex) {
  const o = hexToOklch(hex)
  const h = o.h || 0
  const dark = oklchToHex(0.2, Math.min(o.c * 0.6, 0.06), h)
  const light = oklchToHex(0.98, Math.min(o.c * 0.2, 0.02), h)
  const bg = hexToRGB(hex)
  return calculateContrastRatio(hexToRGB(dark), bg) >= calculateContrastRatio(hexToRGB(light), bg)
    ? dark
    : light
}

const ICON_COPY =
  '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="5" width="8.5" height="8.5" rx="1.5"/><path d="M10.5 5V3.5A1.5 1.5 0 0 0 9 2H3.5A1.5 1.5 0 0 0 2 3.5V9a1.5 1.5 0 0 0 1.5 1.5H5"/></svg>'
const ICON_LOCK =
  '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.5"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/></svg>'
const ICON_UNLOCK =
  '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.5"/><path d="M5.5 7V5a2.5 2.5 0 0 1 4.9-.7"/></svg>'

const ICON_EDIT =
  '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.5 2.5l3 3L6 13H3v-3z"/></svg>'

function getPaletteHexes() {
  return Array.from(schemeColors.querySelectorAll('.history-color')).map(
    (el) => el.dataset.originalHex || rgbToHex(el.style.backgroundColor)
  )
}

function useAsBase(color) {
  hexInput.value = color
  colorPicker.value = color
  updateInputColor(color)
  updateOutputColor()
  addToHistory(color)
  markBaseBand()
  pushUndoState()
}

// Highlight the band that matches the current base color
function markBaseBand() {
  const base = currentColor.hex.toLowerCase()
  for (const band of schemeColors.querySelectorAll('.band')) {
    band.classList.toggle('is-base', band.dataset.originalHex === base)
  }
}

// '#ABC' / 'abc' / '#aabbcc' -> '#aabbcc'; null when not a hex color
function normalizeHex(value) {
  if (!isValidHex(value)) return null
  let h = value.replace('#', '').toLowerCase()
  if (h.length === 3) h = h.replace(/./g, '$&$&')
  return `#${h}`
}

// opts.animate: false for in-place edits (reorder, recolor) so the bands do not replay
// their entrance animation on every change
function displayColorScheme(rawColors, locks, opts = {}) {
  const colors = rawColors.map(normalizeHex).filter(Boolean)
  paletteLocks = colors.map((_, i) => Boolean(locks?.[i]))
  schemeColors.classList.toggle('bands--static', opts.animate === false)
  schemeColors.innerHTML = ''
  colors.forEach((hex, i) => {
    const name = getColorName(hex)
    const band = document.createElement('div')
    band.className = 'band history-color'
    band.dataset.originalHex = hex
    band.style.backgroundColor = hex
    band.style.setProperty('--band-ink', getBandInkColor(hex))
    band.style.setProperty('--i', i)
    band.title = hex
    band.classList.toggle('is-locked', paletteLocks[i])
    band.setAttribute('role', 'group')
    band.setAttribute('aria-label', `${name}, ${hex}`)
    // Static markup only; every palette-derived value goes in via textContent/attributes
    band.innerHTML = `
      <div class="band__top">
        <span class="band__index"></span>
        <div class="band__tools">
          <button type="button" class="band__tool" data-action="copy" title="Copy hex">${ICON_COPY}</button>
          <button type="button" class="band__tool" data-action="lock" title="Lock: keep on Shuffle">${paletteLocks[i] ? ICON_LOCK : ICON_UNLOCK}</button>
          <button type="button" class="band__tool" data-action="edit" title="Edit, move or remove">${ICON_EDIT}</button>
        </div>
      </div>
      <div class="band__meta">
        <button type="button" class="band__name" title="Use as base color"></button>
        <span class="band__hex"></span>
        <span class="band__oklch"></span>
      </div>`
    band.querySelector('.band__index').textContent = String(i + 1).padStart(2, '0')
    band.querySelector('.band__name').textContent = name
    band.querySelector('.band__hex').textContent = hex
    band.querySelector('.band__oklch').textContent = formatOklchString(hexToOklch(hex))
    const copyTool = band.querySelector('[data-action="copy"]')
    copyTool.setAttribute('aria-label', `Copy ${hex}`)
    const lockTool = band.querySelector('[data-action="lock"]')
    lockTool.setAttribute('aria-pressed', String(paletteLocks[i]))
    lockTool.setAttribute('aria-label', `Lock ${name}`)
    const editTool = band.querySelector('[data-action="edit"]')
    editTool.setAttribute('aria-label', `Edit ${name}`)
    editTool.setAttribute('aria-haspopup', 'dialog')
    editTool.addEventListener('click', () => openBandEditor(i))
    attachBandDrag(band, i)
    band.querySelector('.band__name').addEventListener('click', () => useAsBase(hex))
    band.querySelector('[data-action="copy"]').addEventListener('click', () => {
      copyToClipboard(hex, 'Copied', null)
      showToast(`Copied ${hex}`)
    })
    band.querySelector('[data-action="lock"]').addEventListener('click', (e) => {
      paletteLocks[i] = !paletteLocks[i]
      const btn = e.currentTarget
      btn.setAttribute('aria-pressed', String(paletteLocks[i]))
      btn.innerHTML = paletteLocks[i] ? ICON_LOCK : ICON_UNLOCK
      band.classList.toggle('is-locked', paletteLocks[i])
      if (typeof debouncedUpdateURL === 'function') debouncedUpdateURL()
    })
    schemeColors.appendChild(band)
  })
  if (colors.length < MAX_PALETTE) {
    const add = document.createElement('button')
    add.type = 'button'
    add.className = 'bands__add'
    add.setAttribute('aria-label', 'Add a color to the palette')
    add.title = 'Add a color'
    add.textContent = '+'
    add.addEventListener('click', addPaletteColor)
    schemeColors.appendChild(add)
  }
  markBaseBand()
  renderContrastGrid()
  window._updateContrastCheckerFg?.(currentColor.hex)
  if (currentColorblindMode !== 'normal') updateColorblindSimulation()
  if (typeof updateGradientPreview === 'function') updateGradientPreview()
  if (typeof debouncedUpdateURL === 'function') debouncedUpdateURL()
}

// Mark which scheme tab produced the current palette
function setActiveScheme(btn) {
  for (const tab of document.querySelectorAll('.scheme-tabs .tab')) {
    const on = tab === btn
    tab.classList.toggle('active', on)
    tab.setAttribute('aria-pressed', String(on))
  }
}

// Export Functions
function copyToClipboard(text, message, buttonElement) {
  // Use modern clipboard API with fallback
  if (navigator.clipboard?.writeText) {
    navigator.clipboard
      .writeText(text)
      .then(() => {
        showCopyFeedback(buttonElement, message)
      })
      .catch(() => {
        fallbackCopyToClipboard(text, buttonElement, message)
      })
  } else {
    fallbackCopyToClipboard(text, buttonElement, message)
  }
}

function fallbackCopyToClipboard(text, buttonElement, message) {
  const tempInput = document.createElement('textarea')
  tempInput.value = text
  document.body.appendChild(tempInput)
  tempInput.select()
  document.execCommand('copy')
  document.body.removeChild(tempInput)
  showCopyFeedback(buttonElement, message)
}

function showCopyFeedback(buttonElement, message) {
  if (!buttonElement) return
  const originalText = buttonElement.textContent
  buttonElement.textContent = message
  setTimeout(() => {
    buttonElement.textContent = originalText
  }, 1500)
}

// Update Functions
function updateInputColor(hex) {
  if (!isValidHex(hex)) return

  const rgb = hexToRGB(hex)
  const hsl = rgbToHSL(rgb.r, rgb.g, rgb.b)
  const oklchColor = hexToOklch(hex)

  currentColor = {
    hex: hex,
    rgb: rgb,
    hsl: hsl,
    oklch: oklchColor,
  }

  // Update displays
  inputColor.style.backgroundColor = hex
  colorPicker.value = hex
  hexInput.value = hex
  inputColorHex.textContent = hex
  inputColorRgb.textContent = `RGB(${rgb.r}, ${rgb.g}, ${rgb.b})`
  inputColorHsl.textContent = `HSL(${hsl.h}°, ${hsl.s}%, ${hsl.l}%)`

  // Update OKLCH display
  if (inputColorOklch) {
    inputColorOklch.textContent = formatOklchString(oklchColor)
  }

  // Use enhanced color naming
  colorName.textContent = getColorName(hex)

  // The UI's only accent is the user's own base color
  document.documentElement.style.setProperty('--active', hex)

  renderScales()

  // Sync contrast checker foreground
  if (window._updateContrastCheckerFg) {
    window._updateContrastCheckerFg(hex)
  }
}

function updateOutputColor() {
  if (!currentColor) return

  // Get the current values from sliders
  const brightnessValue = parseInt(slider.value, 10)
  const saturationValue = parseInt(saturationSlider.value, 10)
  const hueValue = parseInt(hueSlider.value, 10)

  // Use OKLCH for perceptually uniform color manipulation
  // This provides more consistent results than HSL
  let modifiedOklch = { ...currentColor.oklch }

  // Apply hue change in OKLCH space
  modifiedOklch = alterHueOklch(modifiedOklch, hueValue)

  // Apply chroma (saturation) change in OKLCH space
  modifiedOklch = alterChromaOklch(modifiedOklch, saturationValue)

  // Apply lightness change based on toggle state
  const isToggled = toggleBtn.classList.contains('toggled')
  const mode = isToggled ? 'darken' : 'lighten'
  modifiedOklch = alterLightnessOklch(modifiedOklch, brightnessValue, mode)

  // Convert OKLCH back to hex using culori (with gamut mapping)
  const finalHex = oklchToHex(modifiedOklch.l, modifiedOklch.c, modifiedOklch.h)

  // Get RGB and HSL for display (from the final hex)
  const modifiedRgb = hexToRGB(finalHex)
  const modifiedHsl = rgbToHSL(modifiedRgb.r, modifiedRgb.g, modifiedRgb.b)

  // Update the altered color display
  alteredColor.style.backgroundColor = finalHex
  alteredColorHex.textContent = finalHex
  alteredColorRgb.textContent = `RGB(${modifiedRgb.r}, ${modifiedRgb.g}, ${modifiedRgb.b})`
  alteredColorHsl.textContent = `HSL(${modifiedHsl.h}°, ${modifiedHsl.s}%, ${modifiedHsl.l}%)`

  // Update OKLCH display
  if (alteredColorOklch) {
    alteredColorOklch.textContent = formatOklchString(modifiedOklch)
  }

  // Calculate and show contrast ratio
  const contrast = calculateContrastRatio(currentColor.rgb, modifiedRgb)
  const unchanged = finalHex.toLowerCase() === currentColor.hex.toLowerCase()
  alteredColorText.textContent = unchanged
    ? 'Same as original. Move a slider to modify.'
    : `${contrast.toFixed(2)}:1 against original`

  // Update WCAG badge (meaningless when the two colors are identical)
  updateWCAGBadge(contrast)
  document.getElementById('wcagBadge')?.toggleAttribute('hidden', unchanged)

  // Update modified color name
  if (modifiedColorName) {
    modifiedColorName.textContent = getColorName(finalHex)
  }

  // Update UI preview if function exists
  if (typeof updateUIPreview === 'function') {
    updateUIPreview()
  }
}

// Helper function to calculate relative luminance
function calculateLuminance(r, g, b) {
  const [rs, gs, bs] = [r / 255, g / 255, b / 255].map((val) => {
    return val <= 0.03928 ? val / 12.92 : ((val + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs
}

// Calculate contrast ratio between two colors
function calculateContrastRatio(color1, color2) {
  const l1 = calculateLuminance(color1.r, color1.g, color1.b)
  const l2 = calculateLuminance(color2.r, color2.g, color2.b)
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  return (lighter + 0.05) / (darker + 0.05)
}

// Color History Functions
const addToHistory = (hex) => {
  if (!colorHistoryArray.includes(hex)) {
    colorHistoryArray.unshift(hex)
    if (colorHistoryArray.length > MAX_HISTORY) {
      colorHistoryArray.pop()
    }
    try {
      localStorage.setItem('colorHistory', JSON.stringify(colorHistoryArray))
    } catch (e) {
      console.warn('Failed to save color history to localStorage:', e)
    }
    updateColorHistory()
  }
}

const updateColorHistory = () => {
  const _historyEmpty = document.getElementById('historyEmpty')
  colorHistory.innerHTML = ''

  if (colorHistoryArray.length === 0) {
    // Show empty state
    const emptyState = document.createElement('p')
    emptyState.id = 'historyEmpty'
    emptyState.className = 'history-empty'
    emptyState.textContent = 'No colors saved yet. Pick a color to get started.'
    colorHistory.appendChild(emptyState)
  } else {
    // Show color history
    colorHistoryArray.forEach((hex) => {
      const colorBox = document.createElement('button')
      colorBox.type = 'button'
      colorBox.className = 'history-color'
      colorBox.style.backgroundColor = hex
      colorBox.title = hex
      colorBox.setAttribute('aria-label', `Use ${getColorName(hex)} ${hex}`)
      colorBox.addEventListener('click', () => {
        hexInput.value = hex
        updateInputColor(hex)
        updateOutputColor()
        markBaseBand()
        pushUndoState()
      })
      colorHistory.appendChild(colorBox)
    })
  }
}

// Event Listeners for new features
colorPicker.addEventListener('input', (e) => {
  const color = e.target.value
  hexInput.value = color
  updateInputColor(color)
  updateOutputColor()
})

colorPicker.addEventListener('change', () => {
  addToHistory(currentColor.hex)
  markBaseBand()
  pushUndoState()
})

// ==========================================
// SCALE: 50-950 ramps of the base and a matching neutral
// ==========================================
function renderScaleInto(listEl, scale, label) {
  if (!listEl) return
  const white = { r: 255, g: 255, b: 255 }
  const black = { r: 0, g: 0, b: 0 }
  listEl.replaceChildren(
    ...SCALE_STEPS.map((step) => {
      const hex = scale[step]
      const rgb = hexToRGB(hex)
      const onWhite = calculateContrastRatio(rgb, white)
      const onBlack = calculateContrastRatio(rgb, black)
      const li = document.createElement('li')
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'scale__step'
      btn.style.backgroundColor = hex
      btn.style.color = onWhite > onBlack ? '#ffffff' : '#111111'
      // Visible text stays inside the accessible name (WCAG 2.5.3)
      const verb = document.createElement('span')
      verb.className = 'sr-only'
      verb.textContent = `Copy ${label.toLowerCase()} `
      const num = document.createElement('span')
      num.className = 'scale__num'
      num.textContent = step
      const meta = document.createElement('span')
      meta.className = 'scale__ratio'
      meta.textContent = `${hex}\n${onWhite.toFixed(1)} / ${onBlack.toFixed(1)}`
      btn.append(verb, num, meta)
      btn.addEventListener('click', () => {
        copyToClipboard(hex, 'Copied', null)
        showToast(`Copied ${label.toLowerCase()}-${step} ${hex}`)
      })
      li.append(btn)
      return li
    })
  )
}

function renderScales() {
  renderScaleInto(
    document.getElementById('scaleBase'),
    generateColorScale(currentColor.hex),
    'Primary'
  )
  renderScaleInto(
    document.getElementById('scaleNeutral'),
    generateColorScale(getNeutralSeed(currentColor.hex)),
    'Neutral'
  )
}

clearHistoryBtn.addEventListener('click', () => {
  colorHistoryArray = []
  try {
    localStorage.removeItem('colorHistory')
  } catch (e) {
    console.warn('Failed to clear color history from localStorage:', e)
  }
  updateColorHistory()
})

// Color Scheme Generators - Using OKLCH for perceptually uniform color harmony
const schemeBuilders = {
  complementary: () => [currentColor.hex, getComplementaryColorOklch(currentColor.oklch)],
  analogous: () => [currentColor.hex, ...getAnalogousColorsOklch(currentColor.oklch)],
  triadic: () => [currentColor.hex, ...getTriadicColorsOklch(currentColor.oklch)],
  split: () => [currentColor.hex, ...getSplitComplementaryColorsOklch(currentColor.oklch)],
  square: () => [currentColor.hex, ...getSquareColorsOklch(currentColor.oklch)],
  compound: () => [currentColor.hex, ...getCompoundColorsOklch(currentColor.oklch)],
}

for (const btn of [
  complementaryBtn,
  analogousBtn,
  triadicBtn,
  splitComplementaryBtn,
  squareBtn,
  compoundBtn,
]) {
  if (!btn) continue
  btn.addEventListener('click', () => {
    const build = schemeBuilders[btn.dataset.scheme]
    if (!build) return
    displayColorScheme(build())
    setActiveScheme(btn)
    pushUndoState()
  })
}

// ==========================================
// EXPORT SHEET
// ==========================================
const SCALE_STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]

// Low-chroma seed in the base hue, so the neutral scale is warm/cool to match
function getNeutralSeed(hex) {
  const o = hexToOklch(hex)
  return oklchToHex(0.55, Math.min(o.c, 0.02), o.h || 0)
}

function getExportTokens() {
  const palette = getPaletteHexes()
  const base = currentColor.hex
  const modified = rgbToHex(alteredColor.style.backgroundColor) || base
  return {
    palette: palette.length ? palette : [base],
    base,
    modified,
    primary: generateColorScale(base),
    neutral: generateColorScale(getNeutralSeed(base)),
  }
}

function formatColorValue(hex, mode) {
  return mode === 'oklch' ? formatOklchString(hexToOklch(hex)) : hex
}

function generateCssExport(mode = 'hex') {
  const t = getExportTokens()
  const v = (hex) => formatColorValue(hex, mode)
  const lines = [':root {', '  /* Palette */']
  t.palette.forEach((hex, i) => {
    lines.push(`  --palette-${i + 1}: ${v(hex)}; /* ${getColorName(hex)} */`)
  })
  lines.push(
    `  --base: ${v(t.base)};`,
    `  --modified: ${v(t.modified)};`,
    '',
    '  /* Primary scale */'
  )
  for (const s of SCALE_STEPS) lines.push(`  --primary-${s}: ${v(t.primary[s])};`)
  lines.push('', '  /* Neutral scale */')
  for (const s of SCALE_STEPS) lines.push(`  --neutral-${s}: ${v(t.neutral[s])};`)
  lines.push('}')
  return lines.join('\n')
}

function generateScssExport(mode = 'hex') {
  const t = getExportTokens()
  const v = (hex) => formatColorValue(hex, mode)
  const lines = ['// Palette']
  t.palette.forEach((hex, i) => {
    lines.push(`$palette-${i + 1}: ${v(hex)}; // ${getColorName(hex)}`)
  })
  lines.push(`$base: ${v(t.base)};`, `$modified: ${v(t.modified)};`, '', '$primary: (')
  for (const s of SCALE_STEPS) lines.push(`  ${s}: ${v(t.primary[s])},`)
  lines.push(');', '', '$neutral: (')
  for (const s of SCALE_STEPS) lines.push(`  ${s}: ${v(t.neutral[s])},`)
  lines.push(');')
  return lines.join('\n')
}

function generateJsonExport(mode = 'hex') {
  const t = getExportTokens()
  const v = (hex) => formatColorValue(hex, mode)
  const scale = (obj) => Object.fromEntries(SCALE_STEPS.map((s) => [s, v(obj[s])]))
  return JSON.stringify(
    {
      palette: t.palette.map((hex) => ({ name: getColorName(hex), value: v(hex) })),
      base: v(t.base),
      modified: v(t.modified),
      primary: scale(t.primary),
      neutral: scale(t.neutral),
    },
    null,
    2
  )
}

function generateTailwind4Export(mode = 'hex') {
  const t = getExportTokens()
  const v = (hex) => formatColorValue(hex, mode)
  const lines = ['/* app.css (Tailwind CSS v4) */', '@import "tailwindcss";', '', '@theme {']
  t.palette.forEach((hex, i) => {
    lines.push(`  --color-palette-${i + 1}: ${v(hex)}; /* ${getColorName(hex)} */`)
  })
  lines.push('')
  for (const s of SCALE_STEPS) lines.push(`  --color-primary-${s}: ${v(t.primary[s])};`)
  lines.push('')
  for (const s of SCALE_STEPS) lines.push(`  --color-neutral-${s}: ${v(t.neutral[s])};`)
  lines.push('}')
  return lines.join('\n')
}

const exportFormats = {
  css: { gen: generateCssExport, file: 'color-studio.css', type: 'text/css', modes: true },
  scss: { gen: generateScssExport, file: '_color-studio.scss', type: 'text/x-scss', modes: true },
  json: {
    gen: generateJsonExport,
    file: 'color-studio.json',
    type: 'application/json',
    modes: true,
  },
  tailwind4: { gen: generateTailwind4Export, file: 'app.css', type: 'text/css', modes: true },
  tailwind: {
    gen: () => generateTailwindExport(),
    file: 'tailwind.config.js',
    type: 'text/javascript',
  },
  shadcn: { gen: () => generateShadcnExport(), file: 'globals.css', type: 'text/css' },
  daisyui: {
    gen: () => generateDaisyUIExport(),
    file: 'daisyui.config.js',
    type: 'text/javascript',
  },
  bootstrap: { gen: () => generateBootstrapExport(), file: '_variables.scss', type: 'text/x-scss' },
  theme: {
    gen: (mode) => generateThemeExport(mode),
    file: 'theme.css',
    type: 'text/css',
    modes: true,
  },
  tokens: {
    gen: (mode) => generateTokensExport(mode),
    file: 'color-studio.tokens.json',
    type: 'application/json',
    modes: true,
  },
}

const exportState = { format: 'css', mode: 'hex' }

function getExportCode() {
  const f = exportFormats[exportState.format]
  return f.gen(exportState.mode)
}

function renderExportSheet() {
  const codeEl = document.getElementById('exportCode')
  const swatches = document.getElementById('exportSwatches')
  const modeGroup = document.getElementById('exportModeGroup')
  if (!codeEl) return
  codeEl.textContent = getExportCode()
  if (swatches) {
    swatches.replaceChildren(
      ...getExportTokens().palette.map((hex) => {
        const s = document.createElement('span')
        s.style.backgroundColor = hex
        return s
      })
    )
  }
  if (modeGroup) {
    const supports = Boolean(exportFormats[exportState.format].modes)
    for (const b of modeGroup.querySelectorAll('.segmented__opt')) {
      b.disabled = !supports
      const on = b.dataset.mode === exportState.mode
      b.classList.toggle('active', on)
      b.setAttribute('aria-pressed', String(on))
    }
  }
}

function downloadText(text, filename, type) {
  const blob = new Blob([text], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

function exportPaletteAsSvg() {
  const colors = getExportTokens().palette
  const w = 160
  const h = 220
  const parts = colors.map((hex, i) => {
    const x = i * w
    const ink = getBandInkColor(hex)
    const name = getColorName(hex).replace(/[<&>"]/g, '')
    return `<g><rect x="${x}" y="0" width="${w}" height="${h}" fill="${hex}"/><text x="${x + 12}" y="${h - 36}" fill="${ink}" font-family="Georgia, serif" font-size="18">${name}</text><text x="${x + 12}" y="${h - 14}" fill="${ink}" font-family="monospace" font-size="13">${hex}</text></g>`
  })
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${colors.length * w}" height="${h}" viewBox="0 0 ${colors.length * w} ${h}">${parts.join('')}</svg>`
  downloadText(svg, 'color-studio-palette.svg', 'image/svg+xml')
  showToast('SVG downloaded')
}

function openExportSheet() {
  const dialog = document.getElementById('exportDialog')
  if (!dialog || dialog.open) return
  renderExportSheet()
  dialog.showModal()
}

function initExportSheet() {
  const dialog = document.getElementById('exportDialog')
  if (!dialog) return
  document.getElementById('openExport')?.addEventListener('click', openExportSheet)
  document.getElementById('closeExport')?.addEventListener('click', () => dialog.close())
  // Click on the backdrop closes the sheet
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close()
  })

  const tabs = dialog.querySelectorAll('.export-tabs .tab')
  for (const tab of tabs) {
    tab.addEventListener('click', () => {
      exportState.format = tab.dataset.format
      for (const t of tabs) {
        const on = t === tab
        t.classList.toggle('active', on)
        t.setAttribute('aria-selected', String(on))
      }
      renderExportSheet()
    })
  }

  for (const b of dialog.querySelectorAll('#exportModeGroup .segmented__opt')) {
    b.addEventListener('click', () => {
      exportState.mode = b.dataset.mode
      renderExportSheet()
    })
  }

  document.getElementById('exportCopy')?.addEventListener('click', (e) => {
    copyToClipboard(getExportCode(), 'Copied', e.currentTarget)
  })
  document.getElementById('exportDownload')?.addEventListener('click', () => {
    const f = exportFormats[exportState.format]
    downloadText(getExportCode(), f.file, f.type)
    showToast(`Downloaded ${f.file}`)
  })
  document.getElementById('exportSvg')?.addEventListener('click', exportPaletteAsSvg)
}

document.addEventListener('DOMContentLoaded', initExportSheet)

// ==========================================
// GRADIENT GENERATOR
// ==========================================

// Gradient state
const gradientState = {
  type: 'linear', // 'linear' or 'radial'
  angle: 90,
}

// Get gradient colors from current state
function getGradientColors() {
  // Get scheme colors if available
  const schemeColorsEl = document.getElementById('schemeColors')
  const schemeColorDivs = schemeColorsEl ? schemeColorsEl.querySelectorAll('.history-color') : []

  if (schemeColorDivs.length >= 2) {
    // Use first and last scheme colors for gradient
    const colors = Array.from(schemeColorDivs).map((div) => {
      const bgColor = div.style.backgroundColor
      return rgbToHex(bgColor)
    })
    return colors
  }

  // Fall back to current color and modified color
  const baseColor = currentColor.hex
  const modifiedColor = rgbToHex(alteredColor.style.backgroundColor)

  return [baseColor, modifiedColor]
}

// Generate gradient CSS string with OKLCH interpolation for smoother gradients
function generateGradientCSS() {
  const colors = getGradientColors()
  const colorStops = colors.join(', ')

  // Use OKLCH color space for perceptually uniform gradient interpolation
  // This produces smoother, more vibrant gradients without muddy middle colors
  if (gradientState.type === 'linear') {
    return `linear-gradient(in oklch ${gradientState.angle}deg, ${colorStops})`
  } else if (gradientState.type === 'conic') {
    return `conic-gradient(in oklch from ${gradientState.angle}deg, ${colorStops})`
  } else {
    return `radial-gradient(in oklch circle, ${colorStops})`
  }
}

// Generate gradient CSS with fallback for older browsers
function _generateGradientCSSWithFallback() {
  const colors = getGradientColors()
  const colorStops = colors.join(', ')
  const oklchGradient = generateGradientCSS()

  // Return both the OKLCH gradient and a fallback
  if (gradientState.type === 'linear') {
    const fallback = `linear-gradient(${gradientState.angle}deg, ${colorStops})`
    return { oklch: oklchGradient, fallback }
  } else {
    const fallback = `radial-gradient(circle, ${colorStops})`
    return { oklch: oklchGradient, fallback }
  }
}

// Update gradient preview and code display
function updateGradientPreview() {
  const gradientPreview = document.getElementById('gradientPreview')
  const gradientCode = document.getElementById('gradientCode')

  if (!gradientPreview || !gradientCode) return

  const gradientCSS = generateGradientCSS()
  gradientPreview.style.background = gradientCSS
  gradientCode.textContent = gradientCSS
}

// Initialize gradient generator
function initGradientGenerator() {
  const linearBtn = document.getElementById('linearGradientBtn')
  const radialBtn = document.getElementById('radialGradientBtn')
  const conicBtn = document.getElementById('conicGradientBtn')
  const angleSlider = document.getElementById('gradientAngle')
  const angleText = document.getElementById('gradientAngleText')
  const angleControl = document.getElementById('gradientAngleControl')
  const copyGradientBtn = document.getElementById('copyGradientBtn')

  if (!linearBtn || !radialBtn || !angleSlider) return

  // Type toggle buttons
  const setActiveType = (type, activeBtn, showAngle) => {
    gradientState.type = type
    for (const btn of [linearBtn, radialBtn, conicBtn]) {
      if (btn) btn.classList.toggle('active', btn === activeBtn)
    }
    if (angleControl) angleControl.classList.toggle('hidden', !showAngle)
    updateGradientPreview()
  }

  linearBtn.addEventListener('click', () => setActiveType('linear', linearBtn, true))
  radialBtn.addEventListener('click', () => setActiveType('radial', radialBtn, false))
  if (conicBtn) {
    conicBtn.addEventListener('click', () => setActiveType('conic', conicBtn, true))
  }

  // Angle slider
  angleSlider.addEventListener('input', () => {
    gradientState.angle = parseInt(angleSlider.value, 10)
    if (angleText) {
      angleText.textContent = `Angle: ${gradientState.angle}deg`
    }
    updateGradientPreview()
  })

  // Copy button
  if (copyGradientBtn) {
    copyGradientBtn.addEventListener('click', (e) => {
      const gradientCSS = generateGradientCSS()
      copyToClipboard(gradientCSS, 'Copied!', e.target)
    })
  }

  // Initial preview
  updateGradientPreview()
}

// Hook gradient update to color changes
const originalUpdateOutputColor = updateOutputColor
updateOutputColor = function (...args) {
  originalUpdateOutputColor.apply(this, args)
  updateGradientPreview()
}

// Hook gradient update to scheme color changes
const originalDisplayColorScheme = displayColorScheme
displayColorScheme = function (...args) {
  originalDisplayColorScheme.apply(this, args)
  updateGradientPreview()
}

// ==========================================
// SHADER BACKGROUND GENERATOR (palette-driven WebGL)
// ==========================================
// HueGrid-inspired animated backgrounds, but seeded from YOUR palette.
// Four presets (Aurora, Mesh, Plasma, Waves). Respects prefers-reduced-motion.

const SHADER_PRESETS = ['aurora', 'mesh', 'plasma', 'waves', 'nebula', 'rings', 'dither']

const shaderState = {
  preset: 0,
  speed: 1,
  raf: null,
  gl: null,
  program: null,
  uniforms: null,
  startTime: 0,
}

// Collect up to 5 palette colors as normalized RGB, padded to 5
function getShaderPalette() {
  const hexes = []
  const schemeColorsEl = document.getElementById('schemeColors')
  const schemeDivs = schemeColorsEl ? schemeColorsEl.querySelectorAll('.history-color') : []
  if (schemeDivs.length >= 2) {
    for (const div of schemeDivs) hexes.push(rgbToHex(div.style.backgroundColor))
  } else {
    hexes.push(currentColor.hex)
    hexes.push(rgbToHex(alteredColor.style.backgroundColor))
  }

  const colors = hexes.slice(0, 5).map((hex) => {
    const { r, g, b } = convertHexToRGB(hex)
    return [r / 255, g / 255, b / 255]
  })
  const count = Math.max(2, colors.length)
  const last = colors[colors.length - 1]
  while (colors.length < 5) colors.push(last)
  return { flat: colors.flat(), count }
}

const SHADER_VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`

const SHADER_FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform int uPreset;
uniform int uCount;
uniform vec3 uColors[5];

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
float noise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash(i), b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0)), d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0; float a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.0; a *= 0.5; }
  return v;
}
vec3 palette(float t) {
  t = clamp(t, 0.0, 1.0) * (float(uCount - 1) - 0.0001);
  vec3 col = uColors[0];
  for (int k = 0; k < 4; k++) {
    if (float(k) <= t && t < float(k + 1)) {
      col = mix(uColors[k], uColors[k + 1], t - float(k));
    }
  }
  return col;
}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float t = uTime;
  vec3 col;
  if (uPreset == 0) {
    float n = fbm(vec2(uv.x * 3.0, uv.y * 2.0 - t * 0.15));
    float bands = fbm(vec2(uv.x * 2.0 + t * 0.1, uv.y * 4.0 + n * 2.0));
    col = palette(bands);
  } else if (uPreset == 1) {
    float m = sin(uv.x * 3.0 + t * 0.3) + sin(uv.y * 3.0 + t * 0.4) + sin((uv.x + uv.y) * 2.0 + t * 0.2);
    m = m / 3.0 * 0.5 + 0.5;
    float n = fbm(uv * 2.0 + t * 0.05);
    col = palette(m * 0.7 + n * 0.3);
  } else if (uPreset == 2) {
    float v = sin(uv.x * 10.0 + t) + sin((uv.y * 10.0 + t) * 0.5) + sin((uv.x * 10.0 + uv.y * 10.0 + t) * 0.5);
    vec2 c = uv * 5.0;
    v += sin(sqrt(c.x * c.x + c.y * c.y + 1.0) + t);
    v = v * 0.25 * 0.5 + 0.5;
    col = palette(v);
  } else if (uPreset == 3) {
    float w = 0.5 + 0.5 * sin(uv.x * 6.2831 + t * 0.5 + fbm(uv * 3.0) * 3.0);
    float y = uv.y + 0.15 * sin(uv.x * 4.0 + t * 0.3);
    col = palette(mix(w, y, 0.5));
  } else if (uPreset == 4) {
    vec2 q = vec2(fbm(uv * 2.0 + vec2(0.0, t * 0.05)), fbm(uv * 2.0 + vec2(3.1, 1.7 - t * 0.05)));
    float n = fbm(uv * 3.0 + q * 2.0);
    col = palette(n);
  } else if (uPreset == 5) {
    float d = distance(uv, vec2(0.5));
    float rings = 0.5 + 0.5 * sin(d * 28.0 - t * 1.2);
    col = palette(rings);
  } else {
    float n = fbm(uv * 4.0 + vec2(t * 0.1, -t * 0.07));
    float bayer = mod(gl_FragCoord.x + gl_FragCoord.y, 2.0) * 0.06;
    col = palette(floor((n + bayer) * 6.0) / 6.0);
  }
  gl_FragColor = vec4(col, 1.0);
}
`

function compileShader(gl, type, src) {
  const shader = gl.createShader(type)
  gl.shaderSource(shader, src)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error('Shader compile error:', gl.getShaderInfoLog(shader))
    gl.deleteShader(shader)
    return null
  }
  return shader
}

function setupShaderProgram(gl) {
  const vert = compileShader(gl, gl.VERTEX_SHADER, SHADER_VERT)
  const frag = compileShader(gl, gl.FRAGMENT_SHADER, SHADER_FRAG)
  if (!vert || !frag) return null
  const program = gl.createProgram()
  gl.attachShader(program, vert)
  gl.attachShader(program, frag)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error('Program link error:', gl.getProgramInfoLog(program))
    return null
  }
  // Full-screen quad
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const aPos = gl.getAttribLocation(program, 'aPos')
  gl.enableVertexAttribArray(aPos)
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)
  gl.useProgram(program)
  return {
    program,
    uniforms: {
      uRes: gl.getUniformLocation(program, 'uRes'),
      uTime: gl.getUniformLocation(program, 'uTime'),
      uPreset: gl.getUniformLocation(program, 'uPreset'),
      uCount: gl.getUniformLocation(program, 'uCount'),
      uColors: gl.getUniformLocation(program, 'uColors'),
    },
  }
}

function renderShaderFrame(timeSeconds) {
  const { gl, uniforms } = shaderState
  if (!gl || !uniforms) return
  const canvas = gl.canvas
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const w = Math.floor(canvas.clientWidth * dpr)
  const h = Math.floor(canvas.clientHeight * dpr)
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w
    canvas.height = h
    gl.viewport(0, 0, w, h)
  }
  const { flat, count } = getShaderPalette()
  gl.uniform2f(uniforms.uRes, w, h)
  gl.uniform1f(uniforms.uTime, timeSeconds)
  gl.uniform1i(uniforms.uPreset, shaderState.preset)
  gl.uniform1i(uniforms.uCount, count)
  gl.uniform3fv(uniforms.uColors, flat)
  gl.drawArrays(gl.TRIANGLES, 0, 3)
}

function startShaderLoop() {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (shaderState.raf) cancelAnimationFrame(shaderState.raf)
  if (prefersReduced) {
    renderShaderFrame(8) // static, visually settled frame
    return
  }
  shaderState.startTime = performance.now()
  const loop = (now) => {
    const elapsed = ((now - shaderState.startTime) / 1000) * shaderState.speed
    renderShaderFrame(elapsed)
    shaderState.raf = requestAnimationFrame(loop)
  }
  shaderState.raf = requestAnimationFrame(loop)
}

function downloadShaderPNG() {
  const { gl } = shaderState
  if (!gl) return
  // Render fresh so the buffer is current, then capture
  renderShaderFrame(((performance.now() - shaderState.startTime) / 1000) * shaderState.speed)
  gl.canvas.toBlob((blob) => {
    if (!blob) return
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `color-studio-${SHADER_PRESETS[shaderState.preset]}.png`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    showToast('Shader background downloaded')
  }, 'image/png')
}

function initShaderBackground() {
  const canvas = document.getElementById('shaderCanvas')
  if (!canvas) return
  const gl = canvas.getContext('webgl', { preserveDrawingBuffer: true })
  if (!gl) {
    const section = document.getElementById('shaderSection')
    if (section) section.classList.add('hidden')
    return
  }
  const setup = setupShaderProgram(gl)
  if (!setup) return
  shaderState.gl = gl
  shaderState.program = setup.program
  shaderState.uniforms = setup.uniforms

  // Preset buttons
  const presetBtns = document.querySelectorAll('.shader-preset-btn')
  for (const btn of presetBtns) {
    btn.addEventListener('click', () => {
      shaderState.preset = parseInt(btn.dataset.preset, 10)
      for (const b of presetBtns) b.classList.toggle('active', b === btn)
      startShaderLoop()
    })
  }

  // Speed slider
  const speedSlider = document.getElementById('shaderSpeed')
  const speedLabel = document.getElementById('shaderSpeedText')
  if (speedSlider) {
    speedSlider.addEventListener('input', () => {
      shaderState.speed = parseInt(speedSlider.value, 10) / 100
      if (speedLabel) speedLabel.textContent = `Speed: ${shaderState.speed.toFixed(1)}x`
    })
  }

  // Download
  const downloadBtn = document.getElementById('shaderDownloadBtn')
  if (downloadBtn) downloadBtn.addEventListener('click', downloadShaderPNG)

  // Pause animation when offscreen (battery / perf)
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          startShaderLoop()
        } else if (shaderState.raf) {
          cancelAnimationFrame(shaderState.raf)
          shaderState.raf = null
        }
      }
    })
    io.observe(canvas)
  } else {
    startShaderLoop()
  }
}

// Random Palette Button
const randomPaletteBtn = document.getElementById('randomPaletteBtn')
if (randomPaletteBtn) {
  randomPaletteBtn.addEventListener('click', generateRandomPalette)
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  // Set initial color
  const initialColor = currentColor.hex
  hexInput.value = initialColor
  colorPicker.value = initialColor

  // Initialize displays
  updateInputColor(initialColor)
  resetSliders() // This will set default modifications
  updateOutputColor()
  updateColorHistory()
  displayColorScheme(generateDefaultPalette(initialColor))

  initThemeToggle()

  // Push initial state to undo stack
  pushUndoState()

  // Initialize keyboard shortcuts
  initKeyboardShortcuts()

  // Initialize gradient generator
  initGradientGenerator()

  // Initialize palette-driven shader background only when its section nears the
  // viewport: compiling WebGL programs at startup blocked the main thread on phones
  const shaderSection = document.getElementById('shaderSection')
  if (shaderSection && 'IntersectionObserver' in window) {
    const lazy = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          lazy.disconnect()
          initShaderBackground()
        }
      },
      { rootMargin: '400px 0px' }
    )
    lazy.observe(shaderSection)
  } else {
    initShaderBackground()
  }
})

// ==========================================
// FEATURE 1: Keyboard Shortcuts
// ==========================================
let isColorLocked = false

function initKeyboardShortcuts() {
  // Undo/Redo shortcuts (work even in inputs)
  document.addEventListener('keydown', (e) => {
    const isMod = e.metaKey || e.ctrlKey
    // Inside a dialog (band editor, library, export) Cmd/Ctrl+Z belongs to the
    // text field; palette undo there would shift the editor's band index
    if (isMod && e.key.toLowerCase() === 'z' && !document.querySelector('dialog[open]')) {
      e.preventDefault()
      if (e.shiftKey) {
        redo()
      } else {
        undo()
      }
      return
    }
  })

  document.addEventListener('keydown', (e) => {
    // Don't trigger shortcuts when typing in inputs
    const activeElement = document.activeElement
    const isTyping =
      activeElement.tagName === 'INPUT' ||
      activeElement.tagName === 'TEXTAREA' ||
      activeElement.isContentEditable

    if (isTyping) return
    // Dialogs own the keyboard while open; on buttons and links Space activates
    // the control, it must not reshuffle the palette
    if (document.querySelector('dialog[open]')) return
    if (e.key === ' ' && e.target.closest?.('button, a, select, summary')) return
    if (e.metaKey || e.ctrlKey) return

    switch (e.key.toLowerCase()) {
      case ' ': // Space = Generate random palette
        e.preventDefault()
        generateRandomPalette()
        break
      case 'l': // L = Lock/unlock current color
        e.preventDefault()
        toggleColorLock()
        break
      case 'c': // C = Copy current modified color
        e.preventDefault()
        copyModifiedColor()
        break
      case 'e': // E = Open the export sheet
        e.preventDefault()
        openExportSheet()
        break
    }
  })

  // Undo/Redo button click handlers
  const undoBtn = document.getElementById('undoBtn')
  const redoBtn = document.getElementById('redoBtn')
  if (undoBtn) undoBtn.addEventListener('click', undo)
  if (redoBtn) redoBtn.addEventListener('click', redo)
}

function toggleColorLock() {
  isColorLocked = !isColorLocked
  const lockIndicator = document.getElementById('lockIndicator')
  if (lockIndicator) {
    lockIndicator.classList.toggle('active', isColorLocked)
    lockIndicator.textContent = isColorLocked ? 'Base locked' : 'Base unlocked'
  }

  // Disable/enable input controls
  hexInput.disabled = isColorLocked
  colorPicker.disabled = isColorLocked
  applyButton.disabled = isColorLocked

  // Visual feedback
  if (isColorLocked) {
    showToast('Color locked')
  } else {
    showToast('Color unlocked')
  }
}

function copyModifiedColor() {
  const hex = rgbToHex(alteredColor.style.backgroundColor)
  navigator.clipboard
    .writeText(hex)
    .then(() => {
      showToast(`Copied ${hex}`)
    })
    .catch(() => {
      // Fallback for older browsers
      const tempInput = document.createElement('input')
      tempInput.value = hex
      document.body.appendChild(tempInput)
      tempInput.select()
      document.execCommand('copy')
      document.body.removeChild(tempInput)
      showToast(`Copied ${hex}`)
    })
}

function showToast(message) {
  let toast = document.getElementById('toast')
  if (!toast) {
    toast = document.createElement('div')
    toast.id = 'toast'
    toast.className = 'toast'
    toast.setAttribute('role', 'status')
    toast.setAttribute('aria-live', 'polite')
    document.body.appendChild(toast)
  }
  toast.textContent = message
  toast.classList.add('show')
  setTimeout(() => {
    toast.classList.remove('show')
  }, 1500)
}

// ==========================================
// FEATURE 2: WCAG Compliance Badges
// ==========================================
function getWCAGBadge(contrastRatio) {
  if (contrastRatio >= 7.0) {
    return { level: 'AAA', class: 'wcag-aaa', label: 'AAA' }
  } else if (contrastRatio >= 4.5) {
    return { level: 'AA', class: 'wcag-aa', label: 'AA' }
  } else if (contrastRatio >= 3.0) {
    return { level: 'AA Large', class: 'wcag-aa-large', label: 'AA Large' }
  } else {
    return { level: 'Fail', class: 'wcag-fail', label: 'Fail' }
  }
}

function updateWCAGBadge(contrastRatio) {
  const badge = getWCAGBadge(contrastRatio)
  let wcagBadge = document.getElementById('wcagBadge')

  if (!wcagBadge) {
    wcagBadge = document.createElement('span')
    wcagBadge.id = 'wcagBadge'
    wcagBadge.className = 'wcag-badge'
    alteredColorText.parentNode.insertBefore(wcagBadge, alteredColorText.nextSibling)
  }

  wcagBadge.className = `wcag-badge ${badge.class}`
  wcagBadge.textContent = badge.label
  wcagBadge.title = `WCAG ${badge.level} - Contrast ratio: ${contrastRatio.toFixed(2)}:1`
}

// ==========================================
// FEATURE 3: Random Palette Generator
// ==========================================
// Five swatches around a base in OKLCH: light tint, two neighbours, the base, a deep shade.
// Ordered light to dark so the stage reads as a considered set, not a random row.
function generateDefaultPalette(hex, spread = 28) {
  const o = hexToOklch(hex)
  const h = o.h || 0
  const c = o.c || 0
  return [
    oklchToHex(Math.min(o.l + 0.22, 0.96), c * 0.45, h),
    oklchToHex(Math.min(o.l + 0.06, 0.92), c, (h - spread + 360) % 360),
    hex,
    oklchToHex(Math.max(o.l - 0.12, 0.3), c, (h + spread) % 360),
    oklchToHex(Math.max(o.l - 0.42, 0.18), Math.min(c * 0.9, 0.12), h),
  ]
}

function generateRandomPalette() {
  // The base lock keeps the base color; per-band locks keep their band
  const baseHex = isColorLocked
    ? currentColor.hex
    : oklchToHex(0.55 + Math.random() * 0.25, 0.07 + Math.random() * 0.11, Math.random() * 360)
  const previous = getPaletteHexes()
  // Keep the palette's current size (bands added or removed by the user) so
  // locks past the fifth band survive
  const fitted = resizePalette(
    generateDefaultPalette(baseHex, 18 + Math.random() * 40),
    previous.length || 5,
    2
  )
  const locks = fitted.colors.map((_, i) => Boolean(paletteLocks[i]))
  const merged = fitted.colors.map((hex, i) => (locks[i] && previous[i] ? previous[i] : hex))

  if (!isColorLocked) {
    const nextBase = merged[fitted.baseIndex]
    hexInput.value = nextBase
    colorPicker.value = nextBase
    updateInputColor(nextBase)
    resetSliders()
    updateOutputColor()
  }

  displayColorScheme(merged, locks)
  setActiveScheme(null)
  pushUndoState()
  showToast(locks.some(Boolean) ? 'Shuffled, locked colors kept' : 'Shuffled')
}

function generateHarmoniousPalette(baseHue, baseSat, baseLight) {
  const palette = []

  // Base color
  const baseRgb = hslToRGB(baseHue, baseSat, baseLight)
  palette.push(convertRGBToHex(baseRgb.r, baseRgb.g, baseRgb.b))

  // Analogous colors (-30, +30)
  const analog1Rgb = hslToRGB((baseHue - 30 + 360) % 360, baseSat, baseLight)
  palette.push(convertRGBToHex(analog1Rgb.r, analog1Rgb.g, analog1Rgb.b))

  const analog2Rgb = hslToRGB((baseHue + 30) % 360, baseSat, baseLight)
  palette.push(convertRGBToHex(analog2Rgb.r, analog2Rgb.g, analog2Rgb.b))

  // Lighter variation
  const lightRgb = hslToRGB(baseHue, baseSat - 10, Math.min(baseLight + 20, 90))
  palette.push(convertRGBToHex(lightRgb.r, lightRgb.g, lightRgb.b))

  // Darker variation
  const darkRgb = hslToRGB(baseHue, baseSat + 10, Math.max(baseLight - 20, 20))
  palette.push(convertRGBToHex(darkRgb.r, darkRgb.g, darkRgb.b))

  return palette
}

// ==========================================
// FEATURE 4: Tailwind Export
// ==========================================
function generateTailwindExport() {
  const t = getExportTokens()
  const scale = (obj, indent) => SCALE_STEPS.map((s) => `${indent}${s}: '${obj[s]}',`).join('\n')
  const palette = t.palette
    .map((hex, i) => `        ${i + 1}: '${hex}', // ${getColorName(hex)}`)
    .join('\n')

  return `// tailwind.config.js (Tailwind CSS v3)
module.exports = {
  theme: {
    extend: {
      colors: {
        palette: {
${palette}
        },
        primary: {
${scale(t.primary, '          ')}
          DEFAULT: '${t.base}',
        },
        neutral: {
${scale(t.neutral, '          ')}
        },
        modified: '${t.modified}',
      },
    },
  },
}`
}

function generateColorScale(hex) {
  // Use OKLCH for perceptually uniform color scale generation
  const oklchColor = hexToOklch(hex)

  const shades = {}
  // OKLCH lightness values (0-1 scale) for Tailwind-like shades
  const lightnessValues = {
    50: 0.97,
    100: 0.94,
    200: 0.86,
    300: 0.77,
    400: 0.66,
    500: 0.55,
    600: 0.45,
    700: 0.37,
    800: 0.29,
    900: 0.21,
    950: 0.13,
  }

  for (const [shade, lightness] of Object.entries(lightnessValues)) {
    // In OKLCH, chroma should be reduced for very light/dark shades
    let adjustedChroma = oklchColor.c
    if (lightness > 0.7) {
      // Reduce chroma for light shades (tints)
      adjustedChroma = oklchColor.c * (1 - (lightness - 0.7) * 1.5)
    } else if (lightness < 0.3) {
      // Slightly reduce chroma for very dark shades
      adjustedChroma = oklchColor.c * (0.7 + lightness)
    }

    shades[shade] = oklchToHex(lightness, adjustedChroma, oklchColor.h)
  }

  return shades
}

// ==========================================
// FEATURE: shadcn/ui Export
// ==========================================
function generateShadcnExport() {
  const modifiedHex = rgbToHex(alteredColor.style.backgroundColor)

  // Get scheme colors from DOM if available
  const schemeColorElements = document.querySelectorAll('#schemeColors .history-color')
  const schemeColors = []
  schemeColorElements.forEach((el) => {
    const hex = el.dataset.originalHex || rgbToHex(el.style.backgroundColor)
    schemeColors.push(hex)
  })

  // Generate HSL values for shadcn format (without deg/%)
  const baseHsl = currentColor.hsl
  const modifiedRgb = hexToRGB(modifiedHex)
  const _modifiedHsl = rgbToHSL(modifiedRgb.r, modifiedRgb.g, modifiedRgb.b)

  // Use scheme colors for secondary/accent if available, otherwise derive from base
  const secondaryHex = schemeColors[1] || generateDerivedColor(currentColor.hex, 30, -10, 5)
  const accentHex = schemeColors[2] || generateDerivedColor(currentColor.hex, 60, 5, -5)

  const secondaryRgb = hexToRGB(secondaryHex)
  const secondaryHsl = rgbToHSL(secondaryRgb.r, secondaryRgb.g, secondaryRgb.b)

  const accentRgb = hexToRGB(accentHex)
  const accentHsl = rgbToHSL(accentRgb.r, accentRgb.g, accentRgb.b)

  // Generate foreground colors (contrasting)
  const primaryFgHsl =
    baseHsl.l > 50 ? { h: baseHsl.h, s: baseHsl.s, l: 10 } : { h: baseHsl.h, s: baseHsl.s, l: 98 }
  const secondaryFgHsl =
    secondaryHsl.l > 50
      ? { h: secondaryHsl.h, s: secondaryHsl.s, l: 10 }
      : { h: secondaryHsl.h, s: secondaryHsl.s, l: 98 }
  const accentFgHsl =
    accentHsl.l > 50
      ? { h: accentHsl.h, s: accentHsl.s, l: 10 }
      : { h: accentHsl.h, s: accentHsl.s, l: 98 }

  // Background and foreground
  const bgHsl = { h: baseHsl.h, s: Math.max(baseHsl.s - 30, 5), l: 98 }
  const fgHsl = { h: baseHsl.h, s: Math.max(baseHsl.s - 30, 5), l: 4 }

  // Card, popover, muted colors
  const cardHsl = { h: baseHsl.h, s: Math.max(baseHsl.s - 25, 5), l: 100 }
  const mutedHsl = { h: baseHsl.h, s: Math.max(baseHsl.s - 20, 5), l: 96 }
  const mutedFgHsl = { h: baseHsl.h, s: Math.max(baseHsl.s - 30, 5), l: 45 }

  // Border and input colors
  const borderHsl = { h: baseHsl.h, s: Math.max(baseHsl.s - 25, 5), l: 90 }
  const inputHsl = { h: baseHsl.h, s: Math.max(baseHsl.s - 25, 5), l: 90 }
  const ringHsl = { h: baseHsl.h, s: baseHsl.s, l: baseHsl.l }

  // Destructive color (red-based)
  const destructiveHsl = { h: 0, s: 84, l: 60 }
  const destructiveFgHsl = { h: 0, s: 0, l: 98 }

  return `/* shadcn/ui CSS Variables */
/* Add to your globals.css */

@layer base {
  :root {
    --background: ${bgHsl.h} ${bgHsl.s}% ${bgHsl.l}%;
    --foreground: ${fgHsl.h} ${fgHsl.s}% ${fgHsl.l}%;

    --card: ${cardHsl.h} ${cardHsl.s}% ${cardHsl.l}%;
    --card-foreground: ${fgHsl.h} ${fgHsl.s}% ${fgHsl.l}%;

    --popover: ${cardHsl.h} ${cardHsl.s}% ${cardHsl.l}%;
    --popover-foreground: ${fgHsl.h} ${fgHsl.s}% ${fgHsl.l}%;

    --primary: ${baseHsl.h} ${baseHsl.s}% ${baseHsl.l}%;
    --primary-foreground: ${primaryFgHsl.h} ${primaryFgHsl.s}% ${primaryFgHsl.l}%;

    --secondary: ${secondaryHsl.h} ${secondaryHsl.s}% ${secondaryHsl.l}%;
    --secondary-foreground: ${secondaryFgHsl.h} ${secondaryFgHsl.s}% ${secondaryFgHsl.l}%;

    --muted: ${mutedHsl.h} ${mutedHsl.s}% ${mutedHsl.l}%;
    --muted-foreground: ${mutedFgHsl.h} ${mutedFgHsl.s}% ${mutedFgHsl.l}%;

    --accent: ${accentHsl.h} ${accentHsl.s}% ${accentHsl.l}%;
    --accent-foreground: ${accentFgHsl.h} ${accentFgHsl.s}% ${accentFgHsl.l}%;

    --destructive: ${destructiveHsl.h} ${destructiveHsl.s}% ${destructiveHsl.l}%;
    --destructive-foreground: ${destructiveFgHsl.h} ${destructiveFgHsl.s}% ${destructiveFgHsl.l}%;

    --border: ${borderHsl.h} ${borderHsl.s}% ${borderHsl.l}%;
    --input: ${inputHsl.h} ${inputHsl.s}% ${inputHsl.l}%;
    --ring: ${ringHsl.h} ${ringHsl.s}% ${ringHsl.l}%;

    --radius: 0.5rem;
  }
}`
}

// ==========================================
// FEATURE: DaisyUI Export
// ==========================================
function generateDaisyUIExport() {
  const _modifiedHex = rgbToHex(alteredColor.style.backgroundColor)

  // Get scheme colors from DOM if available
  const schemeColorElements = document.querySelectorAll('#schemeColors .history-color')
  const schemeColors = []
  schemeColorElements.forEach((el) => {
    const hex = el.dataset.originalHex || rgbToHex(el.style.backgroundColor)
    schemeColors.push(hex)
  })

  // Primary is the current color
  const primaryHex = currentColor.hex

  // Secondary and accent from scheme or derived
  const secondaryHex = schemeColors[1] || generateDerivedColor(currentColor.hex, 30, -10, 5)
  const accentHex = schemeColors[2] || generateDerivedColor(currentColor.hex, 180, 10, 0)

  // Neutral colors (desaturated, darker version)
  const neutralHex = generateDerivedColor(currentColor.hex, 0, -40, -30)

  // Base colors for content backgrounds
  const baseHsl = currentColor.hsl
  const base100Hex = hslToHex(baseHsl.h, Math.max(baseHsl.s - 30, 5), 98)
  const base200Hex = hslToHex(baseHsl.h, Math.max(baseHsl.s - 30, 5), 94)
  const base300Hex = hslToHex(baseHsl.h, Math.max(baseHsl.s - 30, 5), 88)
  const baseContentHex = hslToHex(baseHsl.h, Math.max(baseHsl.s - 30, 5), 15)

  // State colors
  const infoHex = '#3ABFF8'
  const successHex = '#36D399'
  const warningHex = '#FBBD23'
  const errorHex = '#F87272'

  return `/* DaisyUI Theme Configuration */
/* Add to your tailwind.config.js */

module.exports = {
  daisyui: {
    themes: [
      {
        "color-studio": {
          "primary": "${primaryHex}",
          "primary-content": "${getContrastColor(primaryHex)}",

          "secondary": "${secondaryHex}",
          "secondary-content": "${getContrastColor(secondaryHex)}",

          "accent": "${accentHex}",
          "accent-content": "${getContrastColor(accentHex)}",

          "neutral": "${neutralHex}",
          "neutral-content": "${getContrastColor(neutralHex)}",

          "base-100": "${base100Hex}",
          "base-200": "${base200Hex}",
          "base-300": "${base300Hex}",
          "base-content": "${baseContentHex}",

          "info": "${infoHex}",
          "info-content": "${getContrastColor(infoHex)}",

          "success": "${successHex}",
          "success-content": "${getContrastColor(successHex)}",

          "warning": "${warningHex}",
          "warning-content": "${getContrastColor(warningHex)}",

          "error": "${errorHex}",
          "error-content": "${getContrastColor(errorHex)}",
        },
      },
    ],
  },
}`
}

// ==========================================
// FEATURE: Bootstrap Export
// ==========================================
function generateBootstrapExport() {
  const _modifiedHex = rgbToHex(alteredColor.style.backgroundColor)

  // Get scheme colors from DOM if available
  const schemeColorElements = document.querySelectorAll('#schemeColors .history-color')
  const schemeColors = []
  schemeColorElements.forEach((el) => {
    const hex = el.dataset.originalHex || rgbToHex(el.style.backgroundColor)
    schemeColors.push(hex)
  })

  // Primary is the current color
  const primaryHex = currentColor.hex

  // Secondary from scheme or derived (typically a gray/neutral)
  const secondaryHex = schemeColors[1] || generateDerivedColor(currentColor.hex, 0, -50, 20)

  // Generate full shade scale for primary
  const shades = generateColorScale(primaryHex)

  // Derive other Bootstrap colors
  const baseHsl = currentColor.hsl

  // Success (green-based, can be influenced by primary hue)
  const successHex = '#198754'

  // Info (cyan-based)
  const infoHex = '#0dcaf0'

  // Warning (yellow-based)
  const warningHex = '#ffc107'

  // Danger (red-based)
  const dangerHex = '#dc3545'

  // Light and dark
  const lightHex = hslToHex(baseHsl.h, Math.max(baseHsl.s - 30, 5), 98)
  const darkHex = hslToHex(baseHsl.h, Math.max(baseHsl.s - 30, 10), 15)

  // Body colors
  const bodyBgHex = '#ffffff'
  const bodyColorHex = '#212529'

  // Link color (often same as primary)
  const linkColorHex = primaryHex

  return `// Bootstrap SCSS Variables
// Add to your _variables.scss or before importing Bootstrap

// Theme Colors
$primary: ${primaryHex};
$secondary: ${secondaryHex};
$success: ${successHex};
$info: ${infoHex};
$warning: ${warningHex};
$danger: ${dangerHex};
$light: ${lightHex};
$dark: ${darkHex};

// Primary color shades (for utilities)
$primary-100: ${shades[100]};
$primary-200: ${shades[200]};
$primary-300: ${shades[300]};
$primary-400: ${shades[400]};
$primary-500: ${shades[500]};
$primary-600: ${shades[600]};
$primary-700: ${shades[700]};
$primary-800: ${shades[800]};
$primary-900: ${shades[900]};

// Body
$body-bg: ${bodyBgHex};
$body-color: ${bodyColorHex};

// Links
$link-color: ${linkColorHex};
$link-hover-color: ${shades[700]};

// Border
$border-color: ${hslToHex(baseHsl.h, Math.max(baseHsl.s - 30, 5), 88)};

// Component colors (derived from primary)
$component-active-bg: $primary;
$component-active-color: ${getContrastColor(primaryHex)};

// Theme colors map (optional override)
$theme-colors: (
  "primary": $primary,
  "secondary": $secondary,
  "success": $success,
  "info": $info,
  "warning": $warning,
  "danger": $danger,
  "light": $light,
  "dark": $dark
);`
}

// Helper function to generate a derived color from base
function generateDerivedColor(hex, hueShift, satShift, lightShift) {
  const rgb = hexToRGB(hex)
  const hsl = rgbToHSL(rgb.r, rgb.g, rgb.b)

  const newH = (hsl.h + hueShift + 360) % 360
  const newS = Math.max(0, Math.min(100, hsl.s + satShift))
  const newL = Math.max(0, Math.min(100, hsl.l + lightShift))

  const newRgb = hslToRGB(newH, newS, newL)
  return convertRGBToHex(newRgb.r, newRgb.g, newRgb.b)
}

// Helper function to convert HSL to hex
function hslToHex(h, s, l) {
  const rgb = hslToRGB(h, s, l)
  return convertRGBToHex(rgb.r, rgb.g, rgb.b)
}

// Helper function to get contrasting text color
function getContrastColor(hex) {
  const rgb = hexToRGB(hex)
  // Calculate relative luminance
  const luminance = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255
  return luminance > 0.5 ? '#000000' : '#ffffff'
}

// Validation Functions
function isValidHex(hex) {
  if (!hex) return false

  // Remove # if present
  const strippedHex = hex.replace('#', '')

  // Check if it's a 3 or 6 character hex code
  return /^([0-9A-Fa-f]{3}){1,2}$/.test(strippedHex)
}

// ==========================================
// FEATURE 5: Image Color Extraction
// ==========================================
const imageDropZone = document.getElementById('imageDropZone')
const imageInput = document.getElementById('imageInput')
const uploadBtn = document.getElementById('uploadBtn')
const imageCanvas = document.getElementById('imageCanvas')
const extractedColors = document.getElementById('extractedColors')

// Initialize Image Color Extraction
function initImageColorExtraction() {
  if (!imageDropZone || !imageInput || !uploadBtn) return

  // Click to upload
  uploadBtn.addEventListener('click', (e) => {
    e.stopPropagation()
    imageInput.click()
  })

  imageDropZone.addEventListener('click', () => {
    imageInput.click()
  })

  // File input change
  imageInput.addEventListener('change', (e) => {
    const file = e.target.files[0]
    if (file) {
      processImageFile(file)
    }
  })

  // Drag and drop handlers
  imageDropZone.addEventListener('dragover', (e) => {
    e.preventDefault()
    imageDropZone.classList.add('drag-over')
  })

  imageDropZone.addEventListener('dragleave', (e) => {
    e.preventDefault()
    imageDropZone.classList.remove('drag-over')
  })

  imageDropZone.addEventListener('drop', (e) => {
    e.preventDefault()
    imageDropZone.classList.remove('drag-over')

    const file = e.dataTransfer.files[0]
    if (file?.type.startsWith('image/')) {
      processImageFile(file)
    } else {
      showToast('Please drop an image file')
    }
  })
}

// Process the uploaded image file
function processImageFile(file) {
  const reader = new FileReader()

  reader.onload = (e) => {
    const img = new Image()
    img.onload = () => {
      // Created on first upload: a static <img> with no src sits in the DOM as an empty image
      let thumb = document.getElementById('imageThumb')
      if (!thumb) {
        thumb = document.createElement('img')
        thumb.id = 'imageThumb'
        thumb.className = 'image-thumb'
        document.getElementById('imageInput')?.after(thumb)
      }
      if (thumb) {
        thumb.src = img.src
        thumb.alt = `Uploaded image: ${file.name}`
        thumb.hidden = false
      }
      try {
        extractColorsFromImage(img)
      } catch (err) {
        console.error('Failed to extract colors from image:', err)
        showToast('Failed to extract colors from image')
      }
    }
    img.onerror = () => {
      showToast('Failed to load image')
    }
    img.src = e.target.result
  }

  reader.onerror = () => {
    showToast('Failed to read image file')
  }

  reader.readAsDataURL(file)
}

// Extract dominant colors from image using median-cut quantization
function extractColorsFromImage(img) {
  const canvas = imageCanvas
  const ctx = canvas.getContext('2d')

  // Scale down large images for performance
  const maxSize = 200
  let width = img.width
  let height = img.height

  if (width > maxSize || height > maxSize) {
    if (width > height) {
      height = Math.round((height * maxSize) / width)
      width = maxSize
    } else {
      width = Math.round((width * maxSize) / height)
      height = maxSize
    }
  }

  canvas.width = width
  canvas.height = height
  ctx.drawImage(img, 0, 0, width, height)

  // Get pixel data
  const imageData = ctx.getImageData(0, 0, width, height)
  const pixels = imageData.data

  // Sample pixels (every 4th pixel for performance)
  const sampledPixels = []
  const sampleStep = 4

  for (let i = 0; i < pixels.length; i += 4 * sampleStep) {
    const r = pixels[i]
    const g = pixels[i + 1]
    const b = pixels[i + 2]
    const a = pixels[i + 3]

    // Skip transparent pixels
    if (a < 128) continue

    // Skip near-white and near-black pixels for more interesting colors
    const brightness = (r + g + b) / 3
    if (brightness > 245 || brightness < 10) continue

    sampledPixels.push([r, g, b])
  }

  // Use median-cut algorithm to find dominant colors
  const dominantColors = medianCutQuantize(sampledPixels, 6)

  // Display extracted colors
  displayExtractedColors(dominantColors)

  showToast(`Extracted ${dominantColors.length} colors`)
}

// Median-cut color quantization algorithm
function medianCutQuantize(pixels, numColors) {
  if (pixels.length === 0) return []
  if (pixels.length <= numColors) {
    return pixels.map((p) => convertRGBToHex(p[0], p[1], p[2]))
  }

  // Start with all pixels in one bucket
  const buckets = [pixels]

  // Keep splitting buckets until we have enough
  while (buckets.length < numColors) {
    // Find the bucket with the largest range
    let maxRange = -1
    let maxRangeIndex = 0
    let maxRangeChannel = 0

    buckets.forEach((bucket, index) => {
      if (bucket.length < 2) return

      // Find the range for each color channel
      for (let channel = 0; channel < 3; channel++) {
        const values = bucket.map((p) => p[channel])
        const min = Math.min(...values)
        const max = Math.max(...values)
        const range = max - min

        if (range > maxRange) {
          maxRange = range
          maxRangeIndex = index
          maxRangeChannel = channel
        }
      }
    })

    // If no bucket can be split, stop
    if (maxRange <= 0) break

    // Split the bucket with the largest range
    const bucketToSplit = buckets[maxRangeIndex]
    bucketToSplit.sort((a, b) => a[maxRangeChannel] - b[maxRangeChannel])

    const median = Math.floor(bucketToSplit.length / 2)
    const bucket1 = bucketToSplit.slice(0, median)
    const bucket2 = bucketToSplit.slice(median)

    buckets.splice(maxRangeIndex, 1, bucket1, bucket2)
  }

  // Calculate average color for each bucket
  const colors = buckets
    .map((bucket) => {
      if (bucket.length === 0) return null

      const avg = [0, 0, 0]
      bucket.forEach((pixel) => {
        avg[0] += pixel[0]
        avg[1] += pixel[1]
        avg[2] += pixel[2]
      })

      return convertRGBToHex(
        Math.round(avg[0] / bucket.length),
        Math.round(avg[1] / bucket.length),
        Math.round(avg[2] / bucket.length)
      )
    })
    .filter((c) => c !== null)

  // Sort colors by brightness for better visual display
  colors.sort((a, b) => {
    const rgbA = hexToRGB(a)
    const rgbB = hexToRGB(b)
    const brightnessA = (rgbA.r + rgbA.g + rgbA.b) / 3
    const brightnessB = (rgbB.r + rgbB.g + rgbB.b) / 3
    return brightnessB - brightnessA
  })

  return colors
}

// Display extracted colors as clickable swatches
function displayExtractedColors(colors) {
  extractedColors.innerHTML = ''

  const useBtn = document.getElementById('useExtractedBtn')
  if (useBtn) {
    useBtn.hidden = colors.length === 0
    useBtn.onclick = () => {
      displayColorScheme(colors)
      setActiveScheme(null)
      pushUndoState()
      showToast('Image colors are now the palette')
      document.querySelector('.stage')?.scrollIntoView({ behavior: 'smooth' })
    }
  }

  colors.forEach((hex) => {
    const colorSwatch = document.createElement('button')
    colorSwatch.type = 'button'
    colorSwatch.setAttribute('aria-label', `Use ${hex} as base color`)
    colorSwatch.className = 'extracted-color'
    colorSwatch.style.backgroundColor = hex
    colorSwatch.setAttribute('data-hex', hex)
    colorSwatch.title = `Click to use ${hex}`

    colorSwatch.addEventListener('click', () => {
      // Set as current color
      hexInput.value = hex
      colorPicker.value = hex
      updateInputColor(hex)
      updateOutputColor()
      addToHistory(hex)
      showToast(`Selected ${hex}`)
    })

    extractedColors.appendChild(colorSwatch)
  })
}

// ==========================================
// FEATURE 6: Real-time UI Preview
// ==========================================
const previewCard = document.getElementById('previewCard')
const previewButton = document.getElementById('previewButton')
const previewNav = document.getElementById('previewNav')

// Calculate readable text color (white or black) based on background
function getReadableTextColor(hex) {
  const rgb = hexToRGB(hex)
  const luminance = calculateLuminance(rgb.r, rgb.g, rgb.b)
  return luminance > 0.179 ? '#1a1a1a' : '#ffffff'
}

// Update UI preview with current colors
function updateUIPreview() {
  if (!previewCard || !previewButton || !previewNav) return

  const originalHex = currentColor.hex
  const modifiedHex = rgbToHex(alteredColor.style.backgroundColor) || originalHex

  // Get readable text colors
  const originalTextColor = getReadableTextColor(originalHex)
  const modifiedTextColor = getReadableTextColor(modifiedHex)

  // Update preview card
  previewCard.style.backgroundColor = originalHex

  // Update card header
  const previewHeader = previewCard.querySelector('.preview-header')
  if (previewHeader) {
    previewHeader.style.color = originalTextColor
    previewHeader.style.borderBottomColor = modifiedHex
  }

  // Update card text
  const previewText = previewCard.querySelector('.preview-text')
  if (previewText) {
    previewText.style.color = originalTextColor
    previewText.style.opacity = '0.9'
  }

  // Update button
  previewButton.style.backgroundColor = modifiedHex
  previewButton.style.color = modifiedTextColor

  // Update navigation
  const navItems = previewNav.querySelectorAll('.preview-nav-item')
  navItems.forEach((item, _index) => {
    if (item.classList.contains('active')) {
      item.style.backgroundColor = modifiedHex
      item.style.color = modifiedTextColor
    } else {
      item.style.backgroundColor = 'transparent'
      item.style.color = getComputedStyle(document.documentElement)
        .getPropertyValue('--text-secondary')
        .trim()
    }
  })

  // Update nav background with subtle tint
  const originalRgb = hexToRGB(originalHex)
  previewNav.style.backgroundColor = `rgba(${originalRgb.r}, ${originalRgb.g}, ${originalRgb.b}, 0.1)`
}

// Initialize image extraction feature when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  // Initialize image extraction
  initImageColorExtraction()

  // Initial preview update (after a slight delay to ensure colors are set)
  setTimeout(() => {
    updateUIPreview()
  }, 100)
})

// ==========================================
// FEATURE: Colorblind Simulation
// ==========================================

// Colorblind transformation matrices
const colorblindMatrices = {
  normal: null, // No transformation
  protanopia: [
    [0.567, 0.433, 0],
    [0.558, 0.442, 0],
    [0, 0.242, 0.758],
  ],
  deuteranopia: [
    [0.625, 0.375, 0],
    [0.7, 0.3, 0],
    [0, 0.3, 0.7],
  ],
  tritanopia: [
    [0.95, 0.05, 0],
    [0, 0.433, 0.567],
    [0, 0.475, 0.525],
  ],
}

let currentColorblindMode = 'normal'

// Apply colorblind transformation to RGB values
function applyColorblindTransform(rgb, matrix) {
  if (!matrix) return rgb

  const r = rgb.r / 255
  const g = rgb.g / 255
  const b = rgb.b / 255

  const newR = Math.round(
    Math.min(255, Math.max(0, (matrix[0][0] * r + matrix[0][1] * g + matrix[0][2] * b) * 255))
  )
  const newG = Math.round(
    Math.min(255, Math.max(0, (matrix[1][0] * r + matrix[1][1] * g + matrix[1][2] * b) * 255))
  )
  const newB = Math.round(
    Math.min(255, Math.max(0, (matrix[2][0] * r + matrix[2][1] * g + matrix[2][2] * b) * 255))
  )

  return { r: newR, g: newG, b: newB }
}

// Get simulated hex color for colorblind mode
function getColorblindHex(hex) {
  if (currentColorblindMode === 'normal') return hex

  const rgb = hexToRGB(hex)
  const transformedRgb = applyColorblindTransform(rgb, colorblindMatrices[currentColorblindMode])
  return convertRGBToHex(transformedRgb.r, transformedRgb.g, transformedRgb.b)
}

// Update all color displays with colorblind simulation
function updateColorblindSimulation() {
  const _matrix = colorblindMatrices[currentColorblindMode]

  renderContrastGrid()

  // Update original color box
  if (currentColor?.hex) {
    const simHex = getColorblindHex(currentColor.hex)
    inputColor.style.backgroundColor = simHex
  }

  // Update altered color box
  const alteredHex = rgbToHex(alteredColor.style.backgroundColor)
  if (alteredHex && alteredHex !== 'transparent') {
    const simAlteredHex = getColorblindHex(alteredHex)
    alteredColor.style.backgroundColor = simAlteredHex
  }

  // Update scheme colors
  const schemeColorElements = document.querySelectorAll('#schemeColors .history-color')
  schemeColorElements.forEach((el) => {
    const originalHex = el.dataset.originalHex || rgbToHex(el.style.backgroundColor)
    if (!el.dataset.originalHex) {
      el.dataset.originalHex = originalHex
    }
    const simHex = getColorblindHex(originalHex)
    el.style.backgroundColor = simHex
  })

  // Update preset colors
  const presetColors = document.querySelectorAll('.preset-color')
  presetColors.forEach((el) => {
    const originalHex = el.dataset.color
    const simHex = getColorblindHex(originalHex)
    el.style.backgroundColor = simHex
  })

  // Update history colors
  const historyColors = document.querySelectorAll('#colorHistory .history-color')
  historyColors.forEach((el) => {
    const originalHex = el.title || el.dataset.originalHex
    if (!el.dataset.originalHex && originalHex) {
      el.dataset.originalHex = originalHex
    }
    if (originalHex) {
      const simHex = getColorblindHex(originalHex)
      el.style.backgroundColor = simHex
    }
  })

  // Update extracted colors
  const extractedColors = document.querySelectorAll('.extracted-color')
  extractedColors.forEach((el) => {
    const originalHex = el.dataset.hex
    if (originalHex) {
      const simHex = getColorblindHex(originalHex)
      el.style.backgroundColor = simHex
    }
  })

  // Update UI preview
  if (typeof updateUIPreview === 'function') {
    updateUIPreviewWithColorblind()
  }
}

// Update UI preview with colorblind simulation
function updateUIPreviewWithColorblind() {
  const previewCard = document.getElementById('previewCard')
  const previewButton = document.getElementById('previewButton')
  const previewNav = document.getElementById('previewNav')

  if (!previewCard || !previewButton || !previewNav || !currentColor) return

  // Get modified color
  const modifiedHex = rgbToHex(alteredColor.style.backgroundColor)
  const modifiedRgb = hexToRGB(modifiedHex)
  const originalRgb = hexToRGB(currentColor.hex)

  // Apply colorblind transformation
  const simModifiedRgb = applyColorblindTransform(
    modifiedRgb,
    colorblindMatrices[currentColorblindMode]
  )
  const simOriginalRgb = applyColorblindTransform(
    originalRgb,
    colorblindMatrices[currentColorblindMode]
  )

  // Update preview elements
  previewButton.style.backgroundColor = `rgb(${simModifiedRgb.r}, ${simModifiedRgb.g}, ${simModifiedRgb.b})`

  const activeNavItem = previewNav.querySelector('.preview-nav-item.active')
  if (activeNavItem) {
    activeNavItem.style.backgroundColor = `rgb(${simModifiedRgb.r}, ${simModifiedRgb.g}, ${simModifiedRgb.b})`
  }

  previewNav.style.backgroundColor = `rgba(${simOriginalRgb.r}, ${simOriginalRgb.g}, ${simOriginalRgb.b}, 0.1)`
}

// Initialize colorblind buttons
function initColorblindSimulation() {
  const buttons = document.querySelectorAll('.colorblind-btn')

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      // Update active state
      buttons.forEach((b) => {
        b.classList.remove('active')
        b.setAttribute('aria-pressed', 'false')
      })
      btn.classList.add('active')
      btn.setAttribute('aria-pressed', 'true')

      // Set mode and update display
      currentColorblindMode = btn.dataset.mode
      const simIndicator = document.getElementById('simIndicator')
      if (simIndicator) {
        simIndicator.hidden = currentColorblindMode === 'normal'
        simIndicator.textContent = `Simulating ${btn.textContent.trim().toLowerCase()}`
      }

      // If switching back to normal, restore original colors
      if (currentColorblindMode === 'normal') {
        // Restore original colors
        if (currentColor?.hex) {
          inputColor.style.backgroundColor = currentColor.hex
        }
        updateOutputColor()

        // Restore preset colors
        const presetColors = document.querySelectorAll('.preset-color')
        presetColors.forEach((el) => {
          el.style.backgroundColor = el.dataset.color
        })

        // Restore scheme colors
        const schemeColorElements = document.querySelectorAll('#schemeColors .history-color')
        schemeColorElements.forEach((el) => {
          if (el.dataset.originalHex) {
            el.style.backgroundColor = el.dataset.originalHex
          }
        })

        // Restore history colors
        const historyColors = document.querySelectorAll('#colorHistory .history-color')
        historyColors.forEach((el) => {
          if (el.dataset.originalHex) {
            el.style.backgroundColor = el.dataset.originalHex
          }
        })

        // Restore extracted colors
        const extractedColors = document.querySelectorAll('.extracted-color')
        extractedColors.forEach((el) => {
          if (el.dataset.hex) {
            el.style.backgroundColor = el.dataset.hex
          }
        })

        // Update UI preview
        if (typeof updateUIPreview === 'function') {
          updateUIPreview()
        }
      } else {
        updateColorblindSimulation()
      }

      showToast(`Colorblind mode: ${btn.textContent}`)
    })
  })
}

// ==========================================
// FEATURE: URL State for Sharing
// ==========================================

// Debounce helper
function debounce(func, wait) {
  let timeout
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout)
      func(...args)
    }
    clearTimeout(timeout)
    timeout = setTimeout(later, wait)
  }
}

// Update URL with current state
function updateURL() {
  const params = new URLSearchParams()

  // Add current color (without #)
  params.set('color', currentColor.hex.replace('#', ''))

  // Add slider values
  params.set('brightness', slider.value)
  params.set('saturation', saturationSlider.value)
  params.set('hue', hueSlider.value)

  // Full palette + which bands are locked (additive; old links without p still work)
  const palette = getPaletteHexes()
  if (palette.length) {
    params.set('p', palette.map((h) => h.replace('#', '')).join('-'))
    const locked = paletteLocks.map((on, i) => (on ? i : -1)).filter((i) => i >= 0)
    if (locked.length) params.set('lock', locked.join('.'))
  }

  // Add toggle state (lighten/darken)
  const isDarken = toggleBtn.classList.contains('toggled')
  if (isDarken) {
    params.set('mode', 'darken')
  }

  // Update URL without reload
  history.replaceState(null, '', `?${params.toString()}`)
}

// Debounced version of updateURL
const debouncedUpdateURL = debounce(updateURL, 300)

// Load state from URL
function loadFromURL() {
  const params = new URLSearchParams(window.location.search)

  if (params.has('color')) {
    const colorParam = params.get('color')
    const hex = colorParam.startsWith('#') ? colorParam : `#${colorParam}`

    if (isValidHex(hex)) {
      // Update hex input and color picker
      hexInput.value = hex
      colorPicker.value = hex

      // Update current color
      updateInputColor(hex)

      // Restore brightness/saturation/hue if present
      if (params.has('brightness')) {
        const brightness = parseInt(params.get('brightness'), 10)
        if (!Number.isNaN(brightness) && brightness >= 0 && brightness <= 100) {
          slider.value = brightness
          sliderText.textContent = `Brightness: ${brightness}%`
        }
      }

      if (params.has('saturation')) {
        const saturation = parseInt(params.get('saturation'), 10)
        if (!Number.isNaN(saturation) && saturation >= -100 && saturation <= 100) {
          saturationSlider.value = saturation
          saturationText.textContent = `Saturation: ${saturation}%`
        }
      }

      if (params.has('hue')) {
        const hue = parseInt(params.get('hue'), 10)
        if (!Number.isNaN(hue) && hue >= 0 && hue <= 360) {
          hueSlider.value = hue
          hueText.textContent = `Hue: ${hue}°`
        }
      }

      // Restore darken mode if present
      if (params.get('mode') === 'darken') {
        toggleBtn.classList.add('toggled')
        lightenText.classList.add('unselected')
        darkenText.classList.remove('unselected')
      }

      // Update output color with restored settings
      updateOutputColor()

      // Restore the palette when the link carries one
      if (params.has('p')) {
        const hexes = params
          .get('p')
          .split('-')
          .map((h) => normalizeHex(h))
          .filter(Boolean)
          .slice(0, MAX_PALETTE)
        // filter(Boolean) first: ''.split('.') is [''], and Number('') is 0, which
        // used to lock band 1 on every link that had no lock param
        const lockSet = new Set((params.get('lock') || '').split('.').filter(Boolean).map(Number))
        if (hexes.length)
          displayColorScheme(
            hexes,
            hexes.map((_, i) => lockSet.has(i))
          )
      } else {
        displayColorScheme(generateDefaultPalette(hex))
      }

      return true // Indicates state was loaded from URL
    }
  }

  return false // No state loaded from URL
}

// Copy link to clipboard
function copyShareLink() {
  // Ensure URL is up to date
  updateURL()

  const url = window.location.href

  navigator.clipboard
    .writeText(url)
    .then(() => {
      showToast('Link copied to clipboard!')
    })
    .catch(() => {
      // Fallback for older browsers
      const tempInput = document.createElement('input')
      tempInput.value = url
      document.body.appendChild(tempInput)
      tempInput.select()
      document.execCommand('copy')
      document.body.removeChild(tempInput)
      showToast('Link copied to clipboard!')
    })
}

// Hook into existing functions to update URL on changes
function hookURLUpdates() {
  // Store original updateOutputColor
  const originalUpdateOutputColor = window.updateOutputColor || updateOutputColor

  // Create wrapped version
  const _wrappedUpdateOutputColor = () => {
    originalUpdateOutputColor()
    debouncedUpdateURL()
  }

  // Replace slider event listeners to include URL update
  slider.addEventListener('input', debouncedUpdateURL)
  saturationSlider.addEventListener('input', debouncedUpdateURL)
  hueSlider.addEventListener('input', debouncedUpdateURL)

  // Hook into toggle button
  toggleBtn.addEventListener('click', () => {
    setTimeout(debouncedUpdateURL, 50)
  })

  // Hook into color picker
  colorPicker.addEventListener('input', debouncedUpdateURL)

  // Hook into apply button
  applyButton.addEventListener('click', () => {
    setTimeout(debouncedUpdateURL, 50)
  })

  // Hook into preset colors
  const presetColors = document.querySelectorAll('.preset-color')
  presetColors.forEach((preset) => {
    preset.addEventListener('click', () => {
      setTimeout(debouncedUpdateURL, 50)
    })
  })
}

// Initialize Copy Link button
function initCopyLinkButton() {
  const copyLinkBtn = document.getElementById('copyLink')
  if (copyLinkBtn) {
    copyLinkBtn.addEventListener('click', copyShareLink)
  }
}

// Initialize URL state features
document.addEventListener('DOMContentLoaded', () => {
  // Try to load state from URL first
  const loadedFromURL = loadFromURL()

  // Initialize colorblind simulation
  initColorblindSimulation()

  // Initialize Copy Link button
  initCopyLinkButton()

  // Hook URL updates to existing controls
  hookURLUpdates()

  // Initialize contrast checker
  initContrastChecker()

  // If loaded from URL, show a toast
  if (loadedFromURL) {
    showToast('Palette loaded from shared link')
  }
})

// =============================================================================
// EXPORT PALETTE AS IMAGE
// =============================================================================

function getSchemeColorsForExport() {
  const swatches = schemeColors.querySelectorAll('.history-color')
  const colors = []
  swatches.forEach((el) => {
    const bg = el.style.backgroundColor
    const hex = rgbToHex(bg)
    const name = getColorName(hex)
    colors.push({ hex, name })
  })
  // Fallback: if no scheme, use base + modified
  if (colors.length === 0) {
    colors.push({ hex: currentColor.hex, name: getColorName(currentColor.hex) })
    const modHex = rgbToHex(alteredColor.style.backgroundColor)
    if (modHex && modHex !== currentColor.hex) {
      colors.push({ hex: modHex, name: getColorName(modHex) })
    }
  }
  return colors
}

function exportPaletteAsImage() {
  const colors = getSchemeColorsForExport()
  const canvas = document.createElement('canvas')
  const WIDTH = 1200
  const HEIGHT = 630
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const ctx = canvas.getContext('2d')

  // Paper ground, matching the app's Specimen look
  ctx.fillStyle = '#f7f6f2'
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  // Full-bleed bands like the stage, with names set in each band's own ink
  const pad = 48
  const top = 48
  const bottom = HEIGHT - 84
  const bandWidth = (WIDTH - pad * 2) / colors.length
  colors.forEach((color, i) => {
    const x = pad + i * bandWidth
    ctx.fillStyle = color.hex
    ctx.fillRect(x, top, Math.ceil(bandWidth), bottom - top)

    const ink = getBandInkColor(color.hex)
    ctx.fillStyle = ink
    ctx.textAlign = 'left'
    ctx.font = '400 30px "Instrument Serif", Georgia, serif'
    const name = color.name.length > 18 ? `${color.name.slice(0, 17)}\u2026` : color.name
    ctx.fillText(name, x + 18, bottom - 46)
    ctx.font = '500 16px "Geist Mono", ui-monospace, monospace'
    ctx.fillText(color.hex.toLowerCase(), x + 18, bottom - 20)
  })

  // Wordmark
  ctx.fillStyle = '#22201c'
  ctx.textAlign = 'left'
  ctx.font = '600 18px "Geist", system-ui, sans-serif'
  ctx.fillText('Color', pad, HEIGHT - 34)
  ctx.font = 'italic 400 22px "Instrument Serif", Georgia, serif'
  ctx.fillText('Studio', pad + 52, HEIGHT - 34)
  ctx.textAlign = 'right'
  ctx.font = '400 13px "Geist Mono", ui-monospace, monospace'
  ctx.fillStyle = '#6b6862'
  ctx.fillText('color-studio-mu.vercel.app', WIDTH - pad, HEIGHT - 36)

  // Download
  canvas.toBlob((blob) => {
    if (!blob) return
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'color-studio-palette.png'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    showToast('Palette image downloaded')
  }, 'image/png')
}

// Initialize Export Image button
document.addEventListener('DOMContentLoaded', () => {
  const exportImageBtn = document.getElementById('exportImage')
  if (exportImageBtn) {
    exportImageBtn.addEventListener('click', exportPaletteAsImage)
  }
})

// =============================================================================
// CONTRAST CHECKER
// =============================================================================

function initContrastChecker() {
  const fgInput = document.getElementById('contrastFg')
  const bgInput = document.getElementById('contrastBg')
  const fgPicker = document.getElementById('contrastFgPicker')
  const bgPicker = document.getElementById('contrastBgPicker')
  const swapBtn = document.getElementById('contrastSwapBtn')
  const suggestBtn = document.getElementById('contrastSuggestBtn')
  const ratioValue = document.getElementById('contrastRatioValue')
  const preview = document.getElementById('contrastPreview')
  const badgeAaNormal = document.getElementById('badgeAaNormal')
  const badgeAaLarge = document.getElementById('badgeAaLarge')
  const badgeAaaNormal = document.getElementById('badgeAaaNormal')
  const badgeAaaLarge = document.getElementById('badgeAaaLarge')

  if (!fgInput || !bgInput) return

  // Set foreground to current color on init
  const initialFg = currentColor.hex || '#000000'
  fgInput.value = initialFg
  fgPicker.value = initialFg

  function updateContrastDisplay() {
    let fg = fgInput.value.trim()
    let bg = bgInput.value.trim()

    if (!isValidHex(fg) || !isValidHex(bg)) return

    // Normalize short hex
    if (fg.length === 4) fg = `#${fg[1]}${fg[1]}${fg[2]}${fg[2]}${fg[3]}${fg[3]}`
    if (bg.length === 4) bg = `#${bg[1]}${bg[1]}${bg[2]}${bg[2]}${bg[3]}${bg[3]}`

    const fgRgb = hexToRGB(fg)
    const bgRgb = hexToRGB(bg)
    const ratio = calculateContrastRatio(fgRgb, bgRgb)

    ratioValue.textContent = `${ratio.toFixed(2)}:1`

    function setBadge(el, passes) {
      el.textContent = passes ? 'Pass' : 'Fail'
      el.className = `contrast-badge ${passes ? 'pass' : 'fail'}`
    }

    setBadge(badgeAaNormal, ratio >= 4.5)
    setBadge(badgeAaLarge, ratio >= 3.0)
    setBadge(badgeAaaNormal, ratio >= 7.0)
    setBadge(badgeAaaLarge, ratio >= 4.5)

    preview.style.backgroundColor = bg
    preview.style.color = fg

    fgPicker.value = fg.length === 7 ? fg : fgPicker.value
    bgPicker.value = bg.length === 7 ? bg : bgPicker.value
  }

  fgInput.addEventListener('input', updateContrastDisplay)
  bgInput.addEventListener('input', updateContrastDisplay)

  fgPicker.addEventListener('input', () => {
    fgInput.value = fgPicker.value
    updateContrastDisplay()
  })

  bgPicker.addEventListener('input', () => {
    bgInput.value = bgPicker.value
    updateContrastDisplay()
  })

  swapBtn.addEventListener('click', () => {
    const tmp = fgInput.value
    fgInput.value = bgInput.value
    bgInput.value = tmp
    updateContrastDisplay()
  })

  suggestBtn.addEventListener('click', () => {
    const bg = bgInput.value.trim()
    if (!isValidHex(bg)) return

    const bgRgb = hexToRGB(bg)
    let fg = fgInput.value.trim()
    if (!isValidHex(fg)) fg = '#000000'

    const fgOklch = hexToOklch(fg)
    let bestHex = null
    let bestDist = 999

    for (let l = 0; l <= 1; l += 0.005) {
      const candidateHex = oklchToHex(l, fgOklch.c, fgOklch.h)
      const candidateRgb = hexToRGB(candidateHex)
      const ratio = calculateContrastRatio(candidateRgb, bgRgb)

      if (ratio >= 4.5) {
        const dist = Math.abs(l - fgOklch.l)
        if (dist < bestDist) {
          bestHex = candidateHex
          bestDist = dist
        }
      }
    }

    if (bestHex) {
      fgInput.value = bestHex
      fgPicker.value = bestHex
      updateContrastDisplay()
      const newRatio = calculateContrastRatio(hexToRGB(bestHex), bgRgb)
      showToast(`Suggested: ${bestHex} (${newRatio.toFixed(2)}:1)`)
    } else {
      const blackRatio = calculateContrastRatio({ r: 0, g: 0, b: 0 }, bgRgb)
      const whiteRatio = calculateContrastRatio({ r: 255, g: 255, b: 255 }, bgRgb)
      const fallback = blackRatio >= whiteRatio ? '#000000' : '#ffffff'
      fgInput.value = fallback
      fgPicker.value = fallback
      updateContrastDisplay()
      showToast(`No match preserving hue, fell back to ${fallback}`)
    }
  })

  updateContrastDisplay()

  // The base color becomes the background; the text starts as the palette color
  // that reads best on it (falls back to near-black / near-white)
  window._updateContrastCheckerFg = (hex) => {
    const bgRgb = hexToRGB(hex)
    const candidates = [...getPaletteHexes(), '#111111', '#ffffff'].filter((c) => c !== hex)
    let best = candidates[0]
    let bestRatio = 0
    for (const c of candidates) {
      const r = calculateContrastRatio(hexToRGB(c), bgRgb)
      // Prefer a palette color once it clears AA; otherwise keep the highest ratio
      if ((r >= 4.5 && bestRatio < 4.5) || (r > bestRatio && !(bestRatio >= 4.5))) {
        best = c
        bestRatio = r
      }
    }
    bgInput.value = hex
    bgPicker.value = hex
    fgInput.value = best
    fgPicker.value = best
    updateContrastDisplay()
  }
  window._updateContrastCheckerFg(currentColor.hex)

  // Contrast grid cells load an exact pair into the checker
  window._setContrastPair = (fg, bg) => {
    fgInput.value = fg
    fgPicker.value = fg
    bgInput.value = bg
    bgPicker.value = bg
    updateContrastDisplay()
  }
}

// =============================================================================
// FEATURE: Palette Mockup Previews
// =============================================================================

function getPaletteColors() {
  const schemeColorElements = document.querySelectorAll('#schemeColors .history-color')
  const schemeHexes = []
  schemeColorElements.forEach((el) => {
    const hex = el.dataset.originalHex || rgbToHex(el.style.backgroundColor)
    schemeHexes.push(hex)
  })

  const primary = currentColor.hex
  const modified = rgbToHex(alteredColor.style.backgroundColor) || primary
  const secondary = schemeHexes[1] || generateDerivedColor(primary, 30, -10, 5)
  const accent = schemeHexes[2] || generateDerivedColor(primary, 60, 5, -5)
  const bg = generateDerivedColor(primary, 0, -40, 40)

  return { primary, modified, secondary, accent, bg }
}

function updateMockupPreviews() {
  const { primary, modified, secondary, bg } = getPaletteColors()
  const primaryText = getReadableTextColor(primary)
  const secondaryText = getReadableTextColor(secondary)
  const bgText = getReadableTextColor(bg)
  const modifiedText = getReadableTextColor(modified)

  // Dashboard card
  const dashboard = document.getElementById('mockupDashboard')
  if (dashboard) {
    const d = dashboard.querySelector('.mockup-dashboard')
    d.style.backgroundColor = bg
    d.style.color = bgText

    const badge = dashboard.querySelector('.mock-dash-badge')
    badge.style.backgroundColor = secondary
    badge.style.color = secondaryText

    const bars = dashboard.querySelectorAll('.mock-bar')
    bars.forEach((bar, i) => {
      bar.style.backgroundColor = i % 2 === 0 ? primary : secondary
    })

    const icon = dashboard.querySelector('.mock-dash-icon')
    icon.style.color = secondary
  }

  // Landing hero
  const hero = document.getElementById('mockupHero')
  if (hero) {
    const heroBg = hero.querySelector('.mock-hero-bg')
    const primaryRgb = hexToRGB(primary)
    const secondaryRgb = hexToRGB(secondary)
    heroBg.style.background = `linear-gradient(135deg, rgba(${primaryRgb.r},${primaryRgb.g},${primaryRgb.b},0.9), rgba(${secondaryRgb.r},${secondaryRgb.g},${secondaryRgb.b},0.9))`

    const heroContent = hero.querySelector('.mock-hero-content')
    heroContent.style.color = primaryText

    const cta = hero.querySelector('.mock-hero-cta')
    cta.style.backgroundColor = modified
    cta.style.color = modifiedText

    const tagline = hero.querySelector('.mock-hero-tagline')
    tagline.style.color = primaryText
  }

  // Mobile app
  const mobile = document.getElementById('mockupMobile')
  if (mobile) {
    const status = mobile.querySelector('.mock-phone-status')
    status.style.backgroundColor = primary
    status.style.color = primaryText

    const nav = mobile.querySelector('.mock-phone-nav')
    nav.style.backgroundColor = primary
    nav.style.color = primaryText

    const body = mobile.querySelector('.mock-phone-body')
    body.style.backgroundColor = bg
    body.style.color = bgText

    const cards = mobile.querySelectorAll('.mock-phone-card')
    cards.forEach((card) => {
      card.style.backgroundColor = generateDerivedColor(bg, 0, -5, -5)
    })

    const dots = mobile.querySelectorAll('.mock-phone-dot')
    dots.forEach((dot) => {
      dot.style.backgroundColor = secondary
    })

    const progressFill = mobile.querySelector('.mock-phone-progress-fill')
    if (progressFill) {
      progressFill.style.backgroundColor = primary
    }

    const tabBar = mobile.querySelector('.mock-phone-tab-bar')
    tabBar.style.backgroundColor = bg
    const bgTextRgb = hexToRGB(bgText)
    tabBar.style.borderTopColor = `rgba(${bgTextRgb.r},${bgTextRgb.g},${bgTextRgb.b},0.1)`

    const tabs = mobile.querySelectorAll('.mock-tab')
    tabs.forEach((tab) => {
      tab.style.color = tab.classList.contains('active') ? primary : bgText
    })
  }
}

// =============================================================================
// FEATURE: Color Harmony Scoring
// =============================================================================

function getHarmonyPaletteHues() {
  const schemeColorElements = document.querySelectorAll('#schemeColors .history-color')
  const hues = []
  schemeColorElements.forEach((el) => {
    const hex = el.dataset.originalHex || rgbToHex(el.style.backgroundColor)
    const rgb = hexToRGB(hex)
    const hsl = rgbToHSL(rgb.r, rgb.g, rgb.b)
    hues.push({ hex, hsl })
  })
  if (hues.length === 0) {
    const modHex = rgbToHex(alteredColor.style.backgroundColor) || currentColor.hex
    hues.push({ hex: currentColor.hex, hsl: currentColor.hsl })
    const modRgb = hexToRGB(modHex)
    hues.push({ hex: modHex, hsl: rgbToHSL(modRgb.r, modRgb.g, modRgb.b) })
  }
  return hues
}

function computeContrastScore(palette) {
  if (palette.length < 2) return { score: 0, avgRatio: 1 }
  let totalRatio = 0
  let pairs = 0
  for (let i = 0; i < palette.length - 1; i++) {
    const rgb1 = hexToRGB(palette[i].hex)
    const rgb2 = hexToRGB(palette[i + 1].hex)
    totalRatio += calculateContrastRatio(rgb1, rgb2)
    pairs++
  }
  const avgRatio = totalRatio / pairs
  const score = Math.min(100, Math.round((Math.log(avgRatio) / Math.log(21)) * 100))
  return { score, avgRatio }
}

function detectHarmonyType(palette) {
  if (palette.length < 2) return { type: 'None', score: 0 }

  const hues = palette.map((p) => p.hsl.h)
  const diffs = hues.slice(1).map((h) => {
    let d = Math.abs(h - hues[0])
    if (d > 180) d = 360 - d
    return d
  })

  const tolerance = 20
  let type = 'Free'
  let score = 30

  if (palette.length === 2) {
    if (diffs.some((d) => Math.abs(d - 180) < tolerance)) {
      type = 'Complementary'
      score = 90
    } else if (diffs.some((d) => d < 40)) {
      type = 'Analogous'
      score = 80
    } else {
      type = 'Custom'
      score = 50
    }
  } else if (palette.length >= 3) {
    const isTriadic = diffs.every(
      (d) => Math.abs(d - 120) < tolerance || Math.abs(d - 240) < tolerance
    )
    const isAnalogous = diffs.every((d) => d < 60)
    const isSplitComp =
      diffs.some((d) => Math.abs(d - 150) < tolerance) &&
      diffs.some((d) => Math.abs(d - 30) < tolerance || Math.abs(d - 150) < tolerance)
    const hasComplement = diffs.some((d) => Math.abs(d - 180) < tolerance)

    if (isTriadic) {
      type = 'Triadic'
      score = 95
    } else if (isAnalogous) {
      type = 'Analogous'
      score = 85
    } else if (isSplitComp) {
      type = 'Split-Comp'
      score = 90
    } else if (hasComplement) {
      type = 'Compound'
      score = 85
    } else {
      type = 'Custom'
      score = 50
    }
  }

  return { type, score }
}

function computeAccessibilityScore(palette) {
  if (palette.length < 2) return { score: 0, passCount: 0, totalPairs: 0 }

  let passCount = 0
  let totalPairs = 0

  const backgrounds = ['#ffffff', '#000000']
  for (const p of palette) {
    for (const bg of backgrounds) {
      const rgb1 = hexToRGB(p.hex)
      const rgb2 = hexToRGB(bg)
      const ratio = calculateContrastRatio(rgb1, rgb2)
      totalPairs++
      if (ratio >= 4.5) passCount++
    }
  }

  for (let i = 0; i < palette.length; i++) {
    for (let j = i + 1; j < palette.length; j++) {
      const rgb1 = hexToRGB(palette[i].hex)
      const rgb2 = hexToRGB(palette[j].hex)
      const ratio = calculateContrastRatio(rgb1, rgb2)
      totalPairs++
      if (ratio >= 4.5) passCount++
    }
  }

  const score = totalPairs > 0 ? Math.round((passCount / totalPairs) * 100) : 0
  return { score, passCount, totalPairs }
}

function setGaugeArc(arcId, percent) {
  const arc = document.getElementById(arcId)
  if (!arc) return
  const circumference = 2 * Math.PI * 34
  const offset = circumference - (percent / 100) * circumference
  arc.style.strokeDasharray = `${circumference}`
  arc.style.strokeDashoffset = `${offset}`

  arc.style.stroke = percent < 40 && arcId !== 'harmonyArc' ? 'var(--signal)' : 'var(--ink)'
}

function updateHarmonyScoring() {
  const palette = getHarmonyPaletteHues()

  const contrastResult = computeContrastScore(palette)
  const contrastScore = contrastResult.score || 0
  const contrastValueEl = document.getElementById('contrastValue')
  const contrastDetailEl = document.getElementById('contrastDetail')
  if (contrastValueEl) contrastValueEl.textContent = contrastScore
  if (contrastDetailEl)
    contrastDetailEl.textContent = `Avg ${(contrastResult.avgRatio || 1).toFixed(1)}:1`
  setGaugeArc('contrastArc', contrastScore)

  const harmonyResult = detectHarmonyType(palette)
  const harmonyValueEl = document.getElementById('harmonyValue')
  const harmonyDetailEl = document.getElementById('harmonyDetail')
  if (harmonyValueEl) harmonyValueEl.textContent = harmonyResult.score
  if (harmonyDetailEl) harmonyDetailEl.textContent = harmonyResult.type
  setGaugeArc('harmonyArc', harmonyResult.score)

  const accessResult = computeAccessibilityScore(palette)
  const accessValueEl = document.getElementById('accessValue')
  const accessDetailEl = document.getElementById('accessDetail')
  if (accessValueEl) accessValueEl.textContent = accessResult.score
  if (accessDetailEl)
    accessDetailEl.textContent = `${accessResult.passCount}/${accessResult.totalPairs} AA`
  setGaugeArc('accessArc', accessResult.score)

  const overall = Math.round(
    contrastScore * 0.35 + harmonyResult.score * 0.3 + accessResult.score * 0.35
  )
  const overallValueEl = document.getElementById('overallValue')
  const overallDetailEl = document.getElementById('overallDetail')
  if (overallValueEl) overallValueEl.textContent = overall
  if (overallDetailEl) {
    if (overall >= 80) overallDetailEl.textContent = 'Excellent'
    else if (overall >= 60) overallDetailEl.textContent = 'Good'
    else if (overall >= 40) overallDetailEl.textContent = 'Fair'
    else overallDetailEl.textContent = 'Needs work'
  }
  setGaugeArc('overallArc', overall)
}

// Observe scheme changes to update mockups and harmony
const schemeObserver = new MutationObserver(() => {
  updateMockupPreviews()
  updateHarmonyScoring()
})
if (schemeColors) {
  schemeObserver.observe(schemeColors, { childList: true })
}

// Observe altered color style changes for real-time updates
const alteredStyleObserver = new MutationObserver(() => {
  updateMockupPreviews()
  updateHarmonyScoring()
})
if (alteredColor) {
  alteredStyleObserver.observe(alteredColor, { attributes: true, attributeFilter: ['style'] })
}

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => {
    updateMockupPreviews()
    updateHarmonyScoring()
  }, 150)
})

// =============================================================================
// SERVICE WORKER REGISTRATION (PWA Support)
// =============================================================================

/**
 * Register service worker for PWA functionality
 * Enables offline support and app installation
 */
function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('/service-worker.js')
        .then((registration) => {
          console.log('[PWA] Service Worker registered:', registration.scope)

          // Check for updates
          registration.addEventListener('updatefound', () => {
            const newWorker = registration.installing
            if (newWorker) {
              newWorker.addEventListener('statechange', () => {
                if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                  // New content available, show update notification
                  showToast('New version available! Refresh to update.')
                }
              })
            }
          })
        })
        .catch((error) => {
          console.error('[PWA] Service Worker registration failed:', error)
        })
    })

    // Handle controller change (when new service worker takes over)
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      console.log('[PWA] New service worker activated')
    })
  }
}

// Initialize PWA
// =============================================================================
// PALETTE EDITING: drag to reorder, add, edit in OKLCH, remove
// =============================================================================

// Re-render after an in-place edit and record it for Undo
function commitPalette(colors, locks) {
  displayColorScheme(colors, locks, { animate: false })
  pushUndoState()
}

function addPaletteColor() {
  const colors = getPaletteHexes()
  if (colors.length >= MAX_PALETTE) return
  const last = colors[colors.length - 1] || currentColor.hex
  commitPalette([...colors, nextColorAfter(last)], [...paletteLocks, false])
  showToast(`Added color ${colors.length + 1}`)
}

function attachBandDrag(band, index) {
  band.draggable = true
  band.addEventListener('dragstart', (e) => {
    dragFromIndex = index
    band.classList.add('is-dragging')
    e.dataTransfer.effectAllowed = 'move'
    // Firefox needs data set to start a drag
    e.dataTransfer.setData('text/plain', String(index))
  })
  band.addEventListener('dragend', () => {
    dragFromIndex = null
    for (const b of schemeColors.querySelectorAll('.band')) {
      b.classList.remove('is-dragging', 'is-drop-target')
    }
  })
  band.addEventListener('dragover', (e) => {
    if (dragFromIndex === null || dragFromIndex === index) return
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    band.classList.add('is-drop-target')
  })
  band.addEventListener('dragleave', () => band.classList.remove('is-drop-target'))
  band.addEventListener('drop', (e) => {
    e.preventDefault()
    if (dragFromIndex === null || dragFromIndex === index) return
    const from = dragFromIndex
    commitPalette(moveItem(getPaletteHexes(), from, index), moveItem(paletteLocks, from, index))
  })
}

function openBandEditor(index) {
  const dialog = document.getElementById('bandEditor')
  const hex = getPaletteHexes()[index]
  if (!dialog || !hex) return
  bandEditor.index = index
  bandEditor.startHex = hex
  bandEditor.wasBase = hex === currentColor.hex.toLowerCase()
  setEditorFromHex(hex)
  dialog.showModal()
}

function setEditorFromHex(hex) {
  const o = hexToOklch(hex)
  document.getElementById('editL').value = Math.round(o.l * 1000) / 10
  document.getElementById('editC').value = Math.round((o.c || 0) * 1000) / 1000
  document.getElementById('editH').value = Math.round(o.h || 0)
  document.getElementById('editHex').value = hex
  // Slider positions are rounded, so remember the exact hex they stand for:
  // opening the editor and pressing Done must not nudge the color
  bandEditor.sourceHex = hex
  bandEditor.sourceKey = editorSliderKey()
  renderEditor()
}

function editorSliderKey() {
  return ['editL', 'editC', 'editH'].map((id) => document.getElementById(id).value).join('|')
}

function readEditorOklch() {
  return {
    l: Number(document.getElementById('editL').value) / 100,
    c: Number(document.getElementById('editC').value),
    h: Number(document.getElementById('editH').value),
  }
}

// Update the editor readouts and the band itself (batched to one frame)
function renderEditor() {
  const { l, c, h } = readEditorOklch()
  const g = gamutInfo(l, c, h)
  if (editorSliderKey() === bandEditor.sourceKey) g.hex = bandEditor.sourceHex
  const colors = getPaletteHexes()
  const i = bandEditor.index
  const count = colors.length
  document.getElementById('bandEditorTitle').textContent = `Color ${String(i + 1).padStart(2, '0')}`
  document.getElementById('editSwatch').style.backgroundColor = g.hex
  document.getElementById('editName').textContent = getColorName(g.hex)
  document.getElementById('editLOut').textContent = `${(l * 100).toFixed(1)}%`
  document.getElementById('editCOut').textContent = c.toFixed(3)
  document.getElementById('editHOut').textContent = `${Math.round(h)}°`
  const hexInputEl = document.getElementById('editHex')
  if (document.activeElement !== hexInputEl) hexInputEl.value = g.hex
  const gamut = document.getElementById('editGamut')
  gamut.textContent = g.srgb
    ? 'Inside sRGB: shows the same on every screen.'
    : g.p3
      ? 'Outside sRGB, inside Display P3. Saved as the nearest sRGB color.'
      : 'Outside Display P3 too. Saved as the nearest sRGB color.'
  gamut.classList.toggle('is-warning', !g.srgb)
  document.getElementById('editMoveLeft').disabled = i <= 0
  document.getElementById('editMoveRight').disabled = i >= count - 1
  document.getElementById('editRemove').disabled = count <= MIN_PALETTE

  cancelAnimationFrame(bandEditor.frame)
  bandEditor.frame = requestAnimationFrame(() => {
    const next = getPaletteHexes()
    if (next[i] === g.hex) return
    next[i] = g.hex
    displayColorScheme(next, paletteLocks, { animate: false })
  })
}

// Bands are re-rendered while editing, so the button that opened the editor is
// gone; send focus back to the same band's edit button instead of <body>
function focusBandTool(index) {
  const bands = schemeColors.querySelectorAll('.band')
  const target = bands[Math.min(index, bands.length - 1)]
  target?.querySelector('[data-action="edit"]')?.focus()
}

function closeBandEditor() {
  const dialog = document.getElementById('bandEditor')
  cancelAnimationFrame(bandEditor.frame)
  const editedIndex = bandEditor.index
  const hex = getPaletteHexes()[bandEditor.index]
  if (dialog?.open) dialog.close()
  if (hex && hex !== bandEditor.startHex) {
    // Editing the base band moves the base with it, so scales and exports follow
    if (bandEditor.wasBase) useAsBase(hex)
    else pushUndoState()
  }
  bandEditor.index = -1
  focusBandTool(editedIndex)
}

function moveEditedBand(delta) {
  const from = bandEditor.index
  const to = from + delta
  const colors = getPaletteHexes()
  if (to < 0 || to >= colors.length) return
  displayColorScheme(moveItem(colors, from, to), moveItem(paletteLocks, from, to), {
    animate: false,
  })
  pushUndoState()
  bandEditor.index = to
  renderEditor()
}

function removeEditedBand() {
  const colors = getPaletteHexes()
  if (colors.length <= MIN_PALETTE) return
  const i = bandEditor.index
  const removed = colors[i]
  // A pending live-preview frame would write into the band that slides into slot i
  cancelAnimationFrame(bandEditor.frame)
  bandEditor.startHex = null
  bandEditor.index = -1
  document.getElementById('bandEditor')?.close()
  commitPalette(
    colors.filter((_, j) => j !== i),
    paletteLocks.filter((_, j) => j !== i)
  )
  focusBandTool(i)
  showToast(`Removed ${getColorName(removed)}`)
}

function initBandEditor() {
  const dialog = document.getElementById('bandEditor')
  if (!dialog) return
  for (const id of ['editL', 'editC', 'editH']) {
    document.getElementById(id).addEventListener('input', renderEditor)
  }
  document.getElementById('editHex').addEventListener('change', (e) => {
    const hex = normalizeHex(e.target.value.trim())
    if (hex) setEditorFromHex(hex)
    else e.target.value = getPaletteHexes()[bandEditor.index] || ''
  })
  document.getElementById('editMoveLeft').addEventListener('click', () => moveEditedBand(-1))
  document.getElementById('editMoveRight').addEventListener('click', () => moveEditedBand(1))
  document.getElementById('editRemove').addEventListener('click', removeEditedBand)
  document.getElementById('editDone').addEventListener('click', closeBandEditor)
  document.getElementById('closeBandEditor').addEventListener('click', closeBandEditor)
  // Esc and backdrop clicks also commit, so nothing typed is ever lost silently
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault()
    closeBandEditor()
  })
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) closeBandEditor()
  })
  const pick = document.getElementById('editEyedropper')
  if (pick && 'EyeDropper' in window) {
    pick.hidden = false
    pick.addEventListener('click', async () => {
      const hex = await pickScreenColor()
      if (hex) setEditorFromHex(hex)
    })
  }
}

document.addEventListener('DOMContentLoaded', initBandEditor)

// =============================================================================
// EYEDROPPER: sample any pixel on screen (Chromium browsers only)
// =============================================================================
async function pickScreenColor() {
  try {
    const result = await new window.EyeDropper().open()
    return normalizeHex(result.sRGBHex) || toHexFromCss(result.sRGBHex)
  } catch {
    // Escape or permission denied: nothing to do
    return null
  }
}

// EyeDropper may return 'rgb(...)' in some versions
function toHexFromCss(value) {
  const parsed = parsePaletteInput(value).colors
  return parsed[0] || null
}

function initEyedropper() {
  const btn = document.getElementById('eyedropperBtn')
  if (!btn || !('EyeDropper' in window)) return
  btn.hidden = false
  btn.addEventListener('click', async () => {
    const hex = await pickScreenColor()
    if (!hex) return
    startFromColor(hex)
    showToast(`Picked ${hex}`)
  })
}

document.addEventListener('DOMContentLoaded', initEyedropper)

// =============================================================================
// LIBRARY: saved palettes and import from pasted text
// =============================================================================

// Replace the palette and base in one step (library, import)
function loadPalette(colors, base, locks) {
  const list = colors.map(normalizeHex).filter(Boolean)
  if (!list.length) return
  const b = normalizeHex(base || '') || list[Math.floor((list.length - 1) / 2)]
  hexInput.value = b
  colorPicker.value = b
  updateInputColor(b)
  resetSliders()
  updateOutputColor()
  addToHistory(b)
  displayColorScheme(list, locks)
  setActiveScheme(null)
  pushUndoState()
}

function getLibraryStore() {
  try {
    const probe = '__cs_probe__'
    localStorage.setItem(probe, '1')
    localStorage.removeItem(probe)
    return localStorage
  } catch {
    return null
  }
}

function importPaletteText(text) {
  const { colors, ignored } = parsePaletteInput(text)
  if (colors.length < MIN_PALETTE) return { ok: false, colors, ignored }
  loadPalette(colors)
  return { ok: true, colors, ignored }
}

function renderLibraryList() {
  const list = document.getElementById('libraryList')
  const empty = document.getElementById('libraryEmpty')
  const store = getLibraryStore()
  if (!list) return
  let items
  try {
    if (!store) throw new Error('Storage unavailable')
    items = readLibrary(store, { strict: true })
  } catch {
    if (empty) {
      empty.hidden = false
      empty.setAttribute('role', 'status')
      empty.textContent =
        'Could not refresh saved palettes. Previously shown items may be out of date. Close and reopen the library to retry.'
    }
    return
  }
  if (empty) {
    empty.setAttribute('role', 'status')
    empty.hidden = items.length > 0
    empty.textContent = 'Nothing saved yet.'
  }
  list.replaceChildren(
    ...items.map((p) => {
      const li = document.createElement('li')
      li.className = 'library__item'
      const strip = document.createElement('span')
      strip.className = 'library__strip'
      strip.setAttribute('aria-hidden', 'true')
      for (const c of p.colors) {
        const chip = document.createElement('span')
        chip.style.backgroundColor = c
        strip.append(chip)
      }
      const name = document.createElement('span')
      name.className = 'library__name'
      name.textContent = p.name
      const meta = document.createElement('span')
      meta.className = 'library__meta'
      meta.textContent = `${p.colors.length} colors`
      const load = document.createElement('button')
      load.type = 'button'
      load.className = 'btn btn--outline btn--sm'
      load.textContent = 'Load'
      load.setAttribute('aria-label', `Load ${p.name}`)
      load.addEventListener('click', () => {
        loadPalette(p.colors, p.base, p.locks)
        document.getElementById('libraryDialog')?.close()
        showToast(`Loaded ${p.name}`)
      })
      const del = document.createElement('button')
      del.type = 'button'
      del.className = 'link-btn'
      del.textContent = 'Delete'
      del.setAttribute('aria-label', `Delete ${p.name}`)
      del.addEventListener('click', () => {
        try {
          if (!store) throw new Error('Storage unavailable')
          removeFromLibrary(store, p.id)
        } catch {
          showToast('Could not delete: library is unreadable or browser storage is full or blocked')
          return
        }
        renderLibraryList()
        showToast(`Deleted ${p.name}`)
      })
      li.append(strip, name, meta, load, del)
      return li
    })
  )
}

function openLibrary() {
  const dialog = document.getElementById('libraryDialog')
  if (!dialog || dialog.open) return
  const nameInput = document.getElementById('librarySaveName')
  if (nameInput) nameInput.value = `${getColorName(currentColor.hex)} palette`
  const status = document.getElementById('libraryImportStatus')
  if (status) status.textContent = ''
  renderLibraryList()
  dialog.showModal()
}

function initLibrary() {
  const dialog = document.getElementById('libraryDialog')
  if (!dialog) return
  document.getElementById('openLibrary')?.addEventListener('click', openLibrary)
  document.getElementById('closeLibrary')?.addEventListener('click', () => dialog.close())
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close()
  })

  document.getElementById('librarySaveForm')?.addEventListener('submit', (e) => {
    e.preventDefault()
    const store = getLibraryStore()
    if (!store) {
      showToast('Could not save: browser storage is unavailable. Your palette has not been saved.')
      return
    }
    const nameInput = document.getElementById('librarySaveName')
    const name = (nameInput?.value || '').trim().slice(0, 60) || 'Untitled palette'
    try {
      saveToLibrary(store, {
        id: `p${Date.now().toString(36)}`,
        name,
        colors: getPaletteHexes(),
        locks: paletteLocks.slice(),
        base: currentColor.hex.toLowerCase(),
        savedAt: Date.now(),
      })
    } catch {
      // Quota exceeded or storage blocked mid-session
      showToast('Could not save: library is unreadable or browser storage is full or blocked')
      return
    }
    renderLibraryList()
    showToast(`Saved ${name}`)
  })

  document.getElementById('libraryImportForm')?.addEventListener('submit', (e) => {
    e.preventDefault()
    const text = document.getElementById('libraryImportText')?.value || ''
    const status = document.getElementById('libraryImportStatus')
    const result = importPaletteText(text)
    if (!result.ok) {
      if (status) {
        status.textContent =
          result.colors.length === 1
            ? 'Found 1 color. A palette needs at least 2.'
            : 'No colors found. Paste hex codes, CSS colors or a Coolors link.'
      }
      return
    }
    dialog.close()
    showToast(
      `Imported ${result.colors.length} colors${result.ignored ? `, skipped ${result.ignored}` : ''}`
    )
  })

  // Pasting several colors into the hex field imports them as a palette
  hexInput.addEventListener('paste', (e) => {
    const text = e.clipboardData?.getData('text') || ''
    const { colors } = parsePaletteInput(text)
    if (colors.length < MIN_PALETTE) return
    e.preventDefault()
    importPaletteText(text)
    showToast(`Imported ${colors.length} colors from the clipboard`)
  })
}

document.addEventListener('DOMContentLoaded', initLibrary)

// =============================================================================
// CONTRAST GRID: every text/background pairing in the palette
// =============================================================================
// APCA guidance (Lc magnitude): 75 body text, 60 other text, 45 large text, 30 non-text
function apcaGrade(lc) {
  const v = Math.abs(lc)
  if (v >= 75) return 'Body'
  if (v >= 60) return 'Text'
  if (v >= 45) return 'Large'
  if (v >= 30) return 'UI only'
  return 'Fail'
}

function renderContrastGrid() {
  const table = document.getElementById('contrastGrid')
  if (!table) return
  const palette = getPaletteHexes()
  const colors = [...palette]
  for (const extra of ['#ffffff', '#000000']) if (!colors.includes(extra)) colors.push(extra)
  const matrix = contrastMatrix(colors)
  const apca = contrastGridState.metric === 'apca'
  let passing = 0
  let pairs = 0

  const chip = (hex) => {
    const wrap = document.createElement('span')
    wrap.className = 'cgrid__chip'
    const dot = document.createElement('span')
    dot.className = 'cgrid__dot'
    dot.style.backgroundColor = getColorblindHex(hex)
    const label = document.createElement('span')
    label.textContent = hex
    wrap.append(dot, label)
    return wrap
  }

  const head = document.createElement('thead')
  const headRow = document.createElement('tr')
  const corner = document.createElement('th')
  corner.scope = 'col'
  corner.className = 'cgrid__corner'
  corner.textContent = 'Text ↓ / Background →'
  headRow.append(corner)
  for (const bg of colors) {
    const th = document.createElement('th')
    th.scope = 'col'
    th.append(chip(bg))
    headRow.append(th)
  }
  head.append(headRow)

  const body = document.createElement('tbody')
  matrix.forEach((row, r) => {
    const tr = document.createElement('tr')
    const th = document.createElement('th')
    th.scope = 'row'
    th.append(chip(colors[r]))
    tr.append(th)
    row.forEach((cell, c) => {
      const td = document.createElement('td')
      if (r === c) {
        td.className = 'cgrid__same'
        td.setAttribute('aria-label', 'Same color')
        tr.append(td)
        return
      }
      pairs++
      const grade = apca ? apcaGrade(cell.apca) : cell.level
      const pass = apca ? Math.abs(cell.apca) >= 60 : cell.ratio >= 4.5
      if (pass) passing++
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = `cgrid__cell${pass ? '' : ' is-fail'}`
      btn.style.backgroundColor = getColorblindHex(cell.bg)
      btn.style.color = getColorblindHex(cell.fg)
      // The "Aa" sample is drawn in CSS: it shows the pair as-is (failing pairs
      // included), while the ratio and grade sit on a readable label
      const sample = document.createElement('span')
      sample.className = 'cgrid__sample'
      sample.setAttribute('aria-hidden', 'true')
      const label = document.createElement('span')
      label.className = 'cgrid__label'
      const value = document.createElement('span')
      value.className = 'cgrid__value'
      value.textContent = apca ? `Lc ${Math.round(Math.abs(cell.apca))}` : cell.ratio.toFixed(1)
      const tag = document.createElement('span')
      tag.className = 'cgrid__grade'
      tag.textContent = grade
      // Name = visible text + screen-reader context, so voice control matches (WCAG 2.5.3)
      const context = document.createElement('span')
      context.className = 'sr-only'
      context.textContent = `: text ${cell.fg} on ${cell.bg}. Open in checker`
      label.append(value, tag)
      btn.append(sample, label, context)
      btn.addEventListener('click', () => {
        window._setContrastPair?.(cell.fg, cell.bg)
        document.getElementById('contrastPreview')?.scrollIntoView({
          behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
          block: 'center',
        })
      })
      td.append(btn)
      tr.append(td)
    })
    body.append(tr)
  })
  table.replaceChildren(head, body)

  const summary = document.getElementById('contrastGridSummary')
  if (summary) {
    summary.textContent = apca
      ? `${passing} of ${pairs} pairs reach Lc 60 for text.`
      : `${passing} of ${pairs} pairs pass AA (4.5:1) for body text.`
  }
}

function initContrastGrid() {
  for (const b of document.querySelectorAll('#contrastMetric .segmented__opt')) {
    b.addEventListener('click', () => {
      contrastGridState.metric = b.dataset.metric
      for (const o of document.querySelectorAll('#contrastMetric .segmented__opt')) {
        const on = o === b
        o.classList.toggle('active', on)
        o.setAttribute('aria-pressed', String(on))
      }
      renderContrastGrid()
    })
  }
  renderContrastGrid()
}

document.addEventListener('DOMContentLoaded', initContrastGrid)

// =============================================================================
// SEMANTIC THEME EXPORT: palette -> light/dark UI roles
// =============================================================================
function getSemanticTheme() {
  return generateSemanticTheme(getExportTokens().palette, currentColor.hex)
}

function generateThemeExport(mode = 'hex') {
  return themeToCss(getSemanticTheme(), (hex) => formatColorValue(hex, mode))
}

function generateTokensExport(mode = 'hex') {
  const t = getExportTokens()
  return themeToDtcg(
    getSemanticTheme(),
    {
      palette: t.palette.map((hex) => ({ hex, name: getColorName(hex) })),
      primary: t.primary,
      neutral: t.neutral,
    },
    (hex) => formatColorValue(hex, mode)
  )
}

// Two small mock screens (light and dark) drawn with the theme roles
function renderThemePreview(container) {
  const theme = getSemanticTheme()
  const card = (mode) => {
    const r = theme[mode]
    const el = document.createElement('div')
    el.className = 'theme-preview__screen'
    el.style.background = r.background
    el.style.color = r.foreground
    el.style.borderColor = r.border
    const label = document.createElement('span')
    label.className = 'theme-preview__mode'
    label.textContent = mode === 'light' ? 'Light' : 'Dark'
    label.style.color = r['muted-foreground']
    const panel = document.createElement('div')
    panel.className = 'theme-preview__card'
    panel.style.background = r.card
    panel.style.color = r['card-foreground']
    panel.style.borderColor = r.border
    const title = document.createElement('strong')
    title.textContent = 'Weekly report'
    const text = document.createElement('p')
    text.textContent = 'Muted text for details.'
    text.style.color = r['muted-foreground']
    text.style.background = r.muted
    const row = document.createElement('div')
    row.className = 'theme-preview__row'
    const primary = document.createElement('span')
    primary.className = 'theme-preview__btn'
    primary.textContent = 'Primary'
    primary.style.background = r.primary
    primary.style.color = r['primary-foreground']
    primary.style.outline = `2px solid ${r.ring}`
    primary.style.outlineOffset = '2px'
    const accent = document.createElement('span')
    accent.className = 'theme-preview__btn'
    accent.textContent = 'Accent'
    accent.style.background = r.accent
    accent.style.color = r['accent-foreground']
    row.append(primary, accent)
    panel.append(title, text, row)
    el.append(label, panel)
    return el
  }
  container.replaceChildren(card('light'), card('dark'))
}

function initThemeExport() {
  // Theme tabs reuse the sheet; the preview only shows for them
  const preview = document.getElementById('exportThemePreview')
  const update = () => {
    if (!preview) return
    const on = exportState.format === 'theme' || exportState.format === 'tokens'
    preview.hidden = !on
    if (on) renderThemePreview(preview)
  }
  const dialog = document.getElementById('exportDialog')
  if (!dialog) return
  for (const tab of dialog.querySelectorAll('.export-tabs .tab'))
    tab.addEventListener('click', update)
  document.getElementById('openExport')?.addEventListener('click', update)
  document.addEventListener('keydown', (e) => {
    if (e.key === 'e' || e.key === 'E') requestAnimationFrame(update)
  })
}

document.addEventListener('DOMContentLoaded', initThemeExport)

registerServiceWorker()

// Exports for testing
export {
  alterChromaOklch,
  alterHueOklch,
  alterLightnessOklch,
  applyColor,
  applyColorblindTransform,
  calculateContrastRatio,
  calculateLuminance,
  convertHexToRGB,
  convertRGBToHex,
  displayColorScheme,
  formatOklchString,
  generateDefaultPalette,
  generateDerivedColor,
  generateHarmoniousPalette,
  getAnalogousColorsOklch,
  getColorName,
  getComplementaryColorOklch,
  getCompoundColorsOklch,
  getContrastColor,
  getPaletteHexes,
  getReadableTextColor,
  getSplitComplementaryColorsOklch,
  getSquareColorsOklch,
  getTriadicColorsOklch,
  getWCAGBadge,
  hexToOklch,
  hexToRGB,
  hslToHex,
  hslToRGB,
  isValidHex,
  oklchToHex,
  rgbToHex,
  rgbToHSL,
}

// =============================================================================
// THEME: system default, manual override stored per browser
// =============================================================================
function initThemeToggle() {
  const btn = document.getElementById('themeToggle')
  if (!btn) return
  const root = document.documentElement
  const media = window.matchMedia?.('(prefers-color-scheme: dark)')
  const isDark = () =>
    root.dataset.theme ? root.dataset.theme === 'dark' : Boolean(media?.matches)
  const sync = () => {
    btn.setAttribute('aria-label', isDark() ? 'Switch to light theme' : 'Switch to dark theme')
  }
  btn.addEventListener('click', () => {
    root.dataset.theme = isDark() ? 'light' : 'dark'
    try {
      localStorage.setItem('cs-theme', root.dataset.theme)
    } catch (_e) {
      // Storage can be unavailable (private mode); the toggle still works for this visit
    }
    sync()
    if (typeof updateMockupPreviews === 'function') updateMockupPreviews()
    if (typeof updateUIPreview === 'function') updateUIPreview()
  })
  media?.addEventListener?.('change', sync)
  sync()
}
