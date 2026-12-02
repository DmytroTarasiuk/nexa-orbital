export interface Chapter {
  id: 'launch' | 'orbit' | 'station' | 'return'
  label: string
  title: string
  body: string
  stats: { k: string; v: string }[]
}

export const CHAPTERS: Chapter[] = [
  {
    id: 'launch',
    label: 'Launch',
    title: 'Eight and a half minutes to orbit.',
    body: 'You lift off reclined, with a window facing up. Three g press you into the seat as the sky turns from blue to violet to black.',
    stats: [
      { k: 'To orbit', v: '8 m 30 s' },
      { k: 'Peak load', v: '3.2 g' },
      { k: 'Top speed', v: '27,600 km/h' },
    ],
  },
  {
    id: 'orbit',
    label: 'Orbit',
    title: 'Then the engines cut out.',
    body: 'Everything goes quiet and you start to float. Earth fills the window. For the next six hours your capsule closes in on the station.',
    stats: [
      { k: 'Altitude', v: '408 km' },
      { k: 'One orbit', v: '92 min' },
      { k: 'Sunrises', v: '16 / day' },
    ],
  },
  {
    id: 'station',
    label: 'Station',
    title: 'Home, for a while.',
    body: 'The hatch opens onto warm light and the smell of coffee. Your cabin, the dome and the galley are all a short float away.',
    stats: [
      { k: 'Guests aboard', v: 'max 9' },
      { k: 'Widest window', v: '2.4 m' },
      { k: 'Crew to guests', v: '1 : 3' },
    ],
  },
  {
    id: 'return',
    label: 'Return',
    title: 'The brightest ride of your life.',
    body: 'The heat shield glows orange outside your window as you come back in. Four parachutes open, you splash down, and a recovery crew has you on deck within the hour.',
    stats: [
      { k: 'Shield temp', v: '1,600 °C' },
      { k: 'Parachutes', v: '4' },
      { k: 'To the deck', v: '< 60 min' },
    ],
  },
]
