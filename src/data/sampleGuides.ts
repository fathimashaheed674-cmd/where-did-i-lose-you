import type { Guide, StepEvent, TestRun } from '../types';

function makeRun(
  id: string,
  versionId: string,
  readerLabel: string,
  createdAt: string,
  events: StepEvent[],
  completed = true,
): TestRun {
  const totalMs = events.reduce((acc, e) => acc + e.durationMs, 0);
  return {
    id,
    versionId,
    readerLabel,
    source: 'sample',
    completed,
    totalMs,
    createdAt,
    events,
  };
}

export const SAMPLE_GUIDES: Guide[] = [
  {
    id: 'apt-402',
    title: 'Reach My Apartment (Gate B → Flat 402)',
    description:
      'Directions sent to friends visiting for the first time. Tested after three consecutive lobby phone calls.',
    category: 'Directions',
    isSample: true,
    createdAt: '2026-12-21T10:00:00.000Z',
    versions: [
      {
        id: 'apt-v1',
        label: 'v1',
        note: 'First WhatsApp message I actually sent friends.',
        createdAt: '2026-12-21T10:00:00.000Z',
        steps: [
          {
            id: 'apt-s1',
            text: 'Head to the main gate and tell the guard you are visiting Flat 402.',
          },
          {
            id: 'apt-s2',
            text: 'Walk straight past the fountain toward the tall building.',
          },
          {
            id: 'apt-s3',
            text: 'Take the elevator to 4, go left down the corridor, and ring the corner door.',
          },
          {
            id: 'apt-s4',
            text: 'Leave your shoes on the rack outside and press the smart bell firmly.',
          },
          {
            id: 'apt-s5',
            text: 'Wait a few seconds for the buzzer click, then open the glass door.',
          },
          {
            id: 'apt-s6',
            text: 'Come right in and grab a spot by the balcony.',
          },
        ],
      },
      {
        id: 'apt-v2',
        label: 'v2',
        note: 'Fixed the Tower B landmark, elevator number trick, and pull-door sign after v1 tests.',
        createdAt: '2026-12-24T15:30:00.000Z',
        steps: [
          {
            id: 'apt-s1',
            text: 'Head to Gate B (next to the blue bakery) and tell the guard you are visiting Flat 402.',
          },
          {
            id: 'apt-s2',
            text: 'Walk straight past the fountain to Tower B — the beige building on your right with the green awning.',
          },
          {
            id: 'apt-s3',
            text: 'Use the right-side elevator (Tower B) and press button "3" — the building skips floor 1, so "3" is our 4th level. Exit left; we are the navy-blue corner door labeled 402.',
          },
          {
            id: 'apt-s4',
            text: 'Leave your shoes on the wooden rack and press the black round doorbell once (ignore the older white switch above it).',
          },
          {
            id: 'apt-s5',
            text: 'Wait ~6 seconds for the buzzer click, then PULL the glass door toward you (it jams if pushed).',
          },
          {
            id: 'apt-s6',
            text: 'Come right in and grab a spot by the balcony.',
          },
        ],
      },
    ],
    runs: [
      // v1 runs (8 sample runs)
      makeRun('apt-r1', 'apt-v1', 'Aisha', '2026-12-21T18:10:00Z', [
        { stepId: 'apt-s1', status: 'done', durationMs: 8200 },
        { stepId: 'apt-s2', status: 'done', durationMs: 24500 }, // silent stall
        {
          stepId: 'apt-s3',
          status: 'lost',
          durationMs: 49000,
          reason: 'missing',
          note: 'There are two elevators and both buildings look tall. Which tower?',
        },
        { stepId: 'apt-s4', status: 'done', durationMs: 11200 },
        { stepId: 'apt-s5', status: 'done', durationMs: 19400 },
        { stepId: 'apt-s6', status: 'done', durationMs: 4200 },
      ]),
      makeRun('apt-r2', 'apt-v1', 'Devon', '2026-12-21T18:35:00Z', [
        { stepId: 'apt-s1', status: 'done', durationMs: 7400 },
        { stepId: 'apt-s2', status: 'done', durationMs: 21800 }, // silent stall
        {
          stepId: 'apt-s3',
          status: 'lost',
          durationMs: 41000,
          reason: 'broken',
          note: 'Keypad goes G, 1, 2, 3 — no 4 button anywhere!',
        },
        {
          stepId: 'apt-s4',
          status: 'lost',
          durationMs: 18500,
          reason: 'cant-find',
          note: 'Pressed the white buzzer twice, realized there is a black smart bell too.',
        },
        { stepId: 'apt-s5', status: 'done', durationMs: 16200 },
        { stepId: 'apt-s6', status: 'done', durationMs: 3900 },
      ]),
      makeRun('apt-r3', 'apt-v1', 'Priya', '2026-12-22T11:00:00Z', [
        { stepId: 'apt-s1', status: 'done', durationMs: 9100 },
        { stepId: 'apt-s2', status: 'done', durationMs: 26400 }, // silent stall
        {
          stepId: 'apt-s3',
          status: 'lost',
          durationMs: 38200,
          reason: 'unclear',
          note: 'Turned left off the left elevator and ended up at 405.',
        },
        { stepId: 'apt-s4', status: 'done', durationMs: 9600 },
        { stepId: 'apt-s5', status: 'done', durationMs: 12100 },
        { stepId: 'apt-s6', status: 'done', durationMs: 5100 },
      ]),
      makeRun(
        'apt-r4',
        'apt-v1',
        'Leo',
        '2026-12-22T14:20:00Z',
        [
          { stepId: 'apt-s1', status: 'done', durationMs: 6800 },
          {
            stepId: 'apt-s2',
            status: 'done',
            durationMs: 23000,
          },
          {
            stepId: 'apt-s3',
            status: 'dropped',
            durationMs: 52000,
            note: 'Gave up and called from the lobby.',
          },
        ],
        false,
      ),
      makeRun('apt-r5', 'apt-v1', 'Sam', '2026-12-22T19:05:00Z', [
        { stepId: 'apt-s1', status: 'done', durationMs: 7900 },
        { stepId: 'apt-s2', status: 'done', durationMs: 12800 },
        {
          stepId: 'apt-s3',
          status: 'lost',
          durationMs: 36500,
          reason: 'too-big',
          note: 'Elevator + direction + door color all packed into one sentence.',
        },
        { stepId: 'apt-s4', status: 'done', durationMs: 8800 },
        { stepId: 'apt-s5', status: 'done', durationMs: 22100 }, // silent stall
        { stepId: 'apt-s6', status: 'done', durationMs: 4400 },
      ]),
      makeRun('apt-r6', 'apt-v1', 'Maya', '2026-12-23T09:15:00Z', [
        { stepId: 'apt-s1', status: 'done', durationMs: 8400 },
        { stepId: 'apt-s2', status: 'done', durationMs: 19900 },
        { stepId: 'apt-s3', status: 'done', durationMs: 33400 },
        {
          stepId: 'apt-s4',
          status: 'lost',
          durationMs: 14200,
          reason: 'unclear',
          note: 'Wasn’t sure which bell worked — both lit up faintly.',
        },
        { stepId: 'apt-s5', status: 'done', durationMs: 21500 }, // silent stall
        { stepId: 'apt-s6', status: 'done', durationMs: 4800 },
      ]),
      makeRun('apt-r7', 'apt-v1', 'Tariq', '2026-12-23T17:40:00Z', [
        { stepId: 'apt-s1', status: 'done', durationMs: 7200 },
        { stepId: 'apt-s2', status: 'done', durationMs: 25100 }, // silent stall
        {
          stepId: 'apt-s3',
          status: 'lost',
          durationMs: 44800,
          reason: 'missing',
          note: 'Main gate put me near Tower A instead of B.',
        },
        { stepId: 'apt-s4', status: 'done', durationMs: 9200 },
        { stepId: 'apt-s5', status: 'done', durationMs: 11400 },
        { stepId: 'apt-s6', status: 'done', durationMs: 3700 },
      ]),
      makeRun('apt-r8', 'apt-v1', 'Nina', '2026-12-23T20:10:00Z', [
        { stepId: 'apt-s1', status: 'done', durationMs: 6500 },
        { stepId: 'apt-s2', status: 'done', durationMs: 9500 },
        { stepId: 'apt-s3', status: 'done', durationMs: 27400 }, // silent stall
        { stepId: 'apt-s4', status: 'done', durationMs: 7600 },
        { stepId: 'apt-s5', status: 'done', durationMs: 10200 },
        { stepId: 'apt-s6', status: 'done', durationMs: 4000 },
      ]),

      // v2 runs (7 sample runs — huge measurable drop!)
      makeRun('apt-r9', 'apt-v2', 'Rohan', '2026-12-24T19:00:00Z', [
        { stepId: 'apt-s1', status: 'done', durationMs: 6100 },
        { stepId: 'apt-s2', status: 'done', durationMs: 7400 },
        { stepId: 'apt-s3', status: 'done', durationMs: 13200 },
        { stepId: 'apt-s4', status: 'done', durationMs: 5800 },
        { stepId: 'apt-s5', status: 'done', durationMs: 7100 },
        { stepId: 'apt-s6', status: 'done', durationMs: 3400 },
      ]),
      makeRun('apt-r10', 'apt-v2', 'Chloe', '2026-12-24T19:40:00Z', [
        { stepId: 'apt-s1', status: 'done', durationMs: 5900 },
        { stepId: 'apt-s2', status: 'done', durationMs: 8200 },
        { stepId: 'apt-s3', status: 'done', durationMs: 14100 },
        { stepId: 'apt-s4', status: 'done', durationMs: 6300 },
        { stepId: 'apt-s5', status: 'done', durationMs: 6900 },
        { stepId: 'apt-s6', status: 'done', durationMs: 3200 },
      ]),
      makeRun('apt-r11', 'apt-v2', 'Zain', '2026-12-25T12:15:00Z', [
        { stepId: 'apt-s1', status: 'done', durationMs: 7100 },
        { stepId: 'apt-s2', status: 'done', durationMs: 6800 },
        {
          stepId: 'apt-s3',
          status: 'lost',
          durationMs: 19400,
          reason: 'cant-find',
          note: 'Right-side elevator was under maintenance, took stairs one flight.',
        },
        { stepId: 'apt-s4', status: 'done', durationMs: 6200 },
        { stepId: 'apt-s5', status: 'done', durationMs: 8400 },
        { stepId: 'apt-s6', status: 'done', durationMs: 3800 },
      ]),
      makeRun('apt-r12', 'apt-v2', 'Elena', '2026-12-25T16:30:00Z', [
        { stepId: 'apt-s1', status: 'done', durationMs: 6400 },
        { stepId: 'apt-s2', status: 'done', durationMs: 7900 },
        { stepId: 'apt-s3', status: 'done', durationMs: 11800 },
        { stepId: 'apt-s4', status: 'done', durationMs: 5400 },
        { stepId: 'apt-s5', status: 'done', durationMs: 6500 },
        { stepId: 'apt-s6', status: 'done', durationMs: 3100 },
      ]),
      makeRun('apt-r13', 'apt-v2', 'Kiran', '2026-12-26T10:05:00Z', [
        { stepId: 'apt-s1', status: 'done', durationMs: 6900 },
        { stepId: 'apt-s2', status: 'done', durationMs: 8100 },
        { stepId: 'apt-s3', status: 'done', durationMs: 12600 },
        { stepId: 'apt-s4', status: 'done', durationMs: 6900 },
        { stepId: 'apt-s5', status: 'done', durationMs: 7400 },
        { stepId: 'apt-s6', status: 'done', durationMs: 3900 },
      ]),
      makeRun('apt-r14', 'apt-v2', 'Omar', '2026-12-26T18:50:00Z', [
        { stepId: 'apt-s1', status: 'done', durationMs: 5700 },
        { stepId: 'apt-s2', status: 'done', durationMs: 6400 },
        { stepId: 'apt-s3', status: 'done', durationMs: 10900 },
        { stepId: 'apt-s4', status: 'done', durationMs: 5100 },
        { stepId: 'apt-s5', status: 'done', durationMs: 6100 },
        { stepId: 'apt-s6', status: 'done', durationMs: 3000 },
      ]),
      makeRun('apt-r15', 'apt-v2', 'Hannah', '2026-12-27T09:20:00Z', [
        { stepId: 'apt-s1', status: 'done', durationMs: 6300 },
        { stepId: 'apt-s2', status: 'done', durationMs: 7200 },
        { stepId: 'apt-s3', status: 'done', durationMs: 12300 },
        { stepId: 'apt-s4', status: 'done', durationMs: 5900 },
        { stepId: 'apt-s5', status: 'done', durationMs: 7600 },
        { stepId: 'apt-s6', status: 'done', durationMs: 3500 },
      ]),
    ],
  },
  {
    id: 'devpost-submit',
    title: 'Submit a Prototype on Devpost',
    description:
      'Checklist sent to first-time student teammates 3 hours before the hackathon deadline.',
    category: 'Onboarding',
    isSample: true,
    createdAt: '2026-12-20T09:00:00.000Z',
    versions: [
      {
        id: 'dp-v1',
        label: 'v1',
        note: 'Quick Slack checklist before deadline night.',
        createdAt: '2026-12-20T09:00:00.000Z',
        steps: [
          {
            id: 'dp-s1',
            text: 'Open the hackathon page and start your project draft.',
          },
          {
            id: 'dp-s2',
            text: 'Invite all teammates from the Manage Team tab.',
          },
          {
            id: 'dp-s3',
            text: 'Add your deployed demo link, public repo, and credit reused tools.',
          },
          {
            id: 'dp-s4',
            text: 'Record a walkthrough and paste the link in the video field.',
          },
          {
            id: 'dp-s5',
            text: 'Check all eligibility boxes and hit Submit Project.',
          },
        ],
      },
      {
        id: 'dp-v2',
        label: 'v2',
        note: 'Split video export + public-link warning after teammates got tripped up.',
        createdAt: '2026-12-24T20:00:00.000Z',
        steps: [
          {
            id: 'dp-s1',
            text: 'Open the hackathon page, click "Start project", and enter a working title (you can rename it until the deadline).',
          },
          {
            id: 'dp-s2',
            text: 'Under "Manage Team", invite teammates by email — remind them to accept inside their inbox before submission.',
          },
          {
            id: 'dp-s3',
            text: 'Paste your live URL (open it in an incognito tab to prove no login is needed) and list every library or asset under "Built with".',
          },
          {
            id: 'dp-s4',
            text: 'Record a 90–120s screen walkthrough, upload it to YouTube as Unlisted (not Private), and paste the watch URL.',
          },
          {
            id: 'dp-s5',
            text: 'Check all eligibility boxes, click "Submit Project", and confirm the green "Submitted" banner appears.',
          },
        ],
      },
    ],
    runs: [
      makeRun('dp-r1', 'dp-v1', 'Riya', '2026-12-20T21:10:00Z', [
        { stepId: 'dp-s1', status: 'done', durationMs: 7400 },
        { stepId: 'dp-s2', status: 'done', durationMs: 11200 },
        {
          stepId: 'dp-s3',
          status: 'lost',
          durationMs: 29400,
          reason: 'unclear',
          note: 'Where do we credit icon packs — inside the story or Built With?',
        },
        {
          stepId: 'dp-s4',
          status: 'lost',
          durationMs: 41200,
          reason: 'broken',
          note: 'Devpost rejected my Google Drive link — apparently needs YouTube or Vimeo!',
        },
        { stepId: 'dp-s5', status: 'done', durationMs: 9100 },
      ]),
      makeRun('dp-r2', 'dp-v1', 'Noah', '2026-12-20T21:40:00Z', [
        { stepId: 'dp-s1', status: 'done', durationMs: 6800 },
        { stepId: 'dp-s2', status: 'done', durationMs: 24800 }, // silent stall
        { stepId: 'dp-s3', status: 'done', durationMs: 14100 },
        {
          stepId: 'dp-s4',
          status: 'lost',
          durationMs: 36800,
          reason: 'missing',
          note: 'Private YouTube link couldn’t be previewed by judges.',
        },
        { stepId: 'dp-s5', status: 'done', durationMs: 7900 },
      ]),
      makeRun('dp-r3', 'dp-v1', 'Meera', '2026-12-21T00:05:00Z', [
        { stepId: 'dp-s1', status: 'done', durationMs: 7100 },
        {
          stepId: 'dp-s2',
          status: 'lost',
          durationMs: 21500,
          reason: 'cant-find',
          note: 'Teammate didn’t realize they had to accept the email invite.',
        },
        { stepId: 'dp-s3', status: 'done', durationMs: 12900 },
        { stepId: 'dp-s4', status: 'done', durationMs: 34200 }, // silent stall
        { stepId: 'dp-s5', status: 'done', durationMs: 8800 },
      ]),
      makeRun('dp-r4', 'dp-v1', 'Ben', '2026-12-21T01:12:00Z', [
        { stepId: 'dp-s1', status: 'done', durationMs: 6200 },
        { stepId: 'dp-s2', status: 'done', durationMs: 9600 },
        { stepId: 'dp-s3', status: 'done', durationMs: 15800 },
        {
          stepId: 'dp-s4',
          status: 'dropped',
          durationMs: 45000,
          note: 'Scrambled to re-export Loom clip to YouTube.',
        },
      ], false),
      makeRun('dp-r5', 'dp-v1', 'Ananya', '2026-12-21T02:00:00Z', [
        { stepId: 'dp-s1', status: 'done', durationMs: 6900 },
        { stepId: 'dp-s2', status: 'done', durationMs: 10100 },
        { stepId: 'dp-s3', status: 'done', durationMs: 22900 }, // silent stall
        {
          stepId: 'dp-s4',
          status: 'lost',
          durationMs: 31800,
          reason: 'too-big',
          note: 'How long should the video be?',
        },
        { stepId: 'dp-s5', status: 'done', durationMs: 7400 },
      ]),
      // v2 runs
      makeRun('dp-r6', 'dp-v2', 'Sana', '2026-12-25T10:15:00Z', [
        { stepId: 'dp-s1', status: 'done', durationMs: 6400 },
        { stepId: 'dp-s2', status: 'done', durationMs: 8200 },
        { stepId: 'dp-s3', status: 'done', durationMs: 10400 },
        { stepId: 'dp-s4', status: 'done', durationMs: 11800 },
        { stepId: 'dp-s5', status: 'done', durationMs: 5600 },
      ]),
      makeRun('dp-r7', 'dp-v2', 'Jake', '2026-12-25T14:20:00Z', [
        { stepId: 'dp-s1', status: 'done', durationMs: 5900 },
        { stepId: 'dp-s2', status: 'done', durationMs: 7600 },
        { stepId: 'dp-s3', status: 'done', durationMs: 11200 },
        { stepId: 'dp-s4', status: 'done', durationMs: 13100 },
        { stepId: 'dp-s5', status: 'done', durationMs: 6100 },
      ]),
      makeRun('dp-r8', 'dp-v2', 'Lina', '2026-12-26T08:40:00Z', [
        { stepId: 'dp-s1', status: 'done', durationMs: 6100 },
        { stepId: 'dp-s2', status: 'done', durationMs: 8900 },
        { stepId: 'dp-s3', status: 'done', durationMs: 9800 },
        { stepId: 'dp-s4', status: 'done', durationMs: 10600 },
        { stepId: 'dp-s5', status: 'done', durationMs: 5200 },
      ]),
      makeRun('dp-r9', 'dp-v2', 'Arjun', '2026-12-26T19:10:00Z', [
        { stepId: 'dp-s1', status: 'done', durationMs: 6600 },
        { stepId: 'dp-s2', status: 'done', durationMs: 7800 },
        { stepId: 'dp-s3', status: 'done', durationMs: 12100 },
        {
          stepId: 'dp-s4',
          status: 'lost',
          durationMs: 18400,
          reason: 'unclear',
          note: 'First time setting YouTube visibility to Unlisted — took a second.',
        },
        { stepId: 'dp-s5', status: 'done', durationMs: 5800 },
      ]),
      makeRun('dp-r10', 'dp-v2', 'Tessa', '2026-12-27T07:50:00Z', [
        { stepId: 'dp-s1', status: 'done', durationMs: 5500 },
        { stepId: 'dp-s2', status: 'done', durationMs: 7100 },
        { stepId: 'dp-s3', status: 'done', durationMs: 9200 },
        { stepId: 'dp-s4', status: 'done', durationMs: 11400 },
        { stepId: 'dp-s5', status: 'done', durationMs: 4900 },
      ]),
    ],
  },
  {
    id: 'wifi-printer',
    title: 'Connect Grandma’s Wi-Fi Printer',
    description:
      'Try rewriting Step 3 into v2 yourself — this guide only has v1 test results so far.',
    category: 'Tech Setup',
    isSample: true,
    createdAt: '2026-12-25T11:00:00.000Z',
    versions: [
      {
        id: 'pr-v1',
        label: 'v1',
        note: 'Texted from memory without looking at the printer.',
        createdAt: '2026-12-25T11:00:00.000Z',
        steps: [
          {
            id: 'pr-s1',
            text: 'Turn on the printer and wait until the blue light stops blinking.',
          },
          {
            id: 'pr-s2',
            text: 'Make sure your phone is connected to the home Wi-Fi network.',
          },
          {
            id: 'pr-s3',
            text: 'Hold the WPS button on the printer and router at the same time to pair them.',
          },
          {
            id: 'pr-s4',
            text: 'Open Settings → Printers and add the IP address printed on the status sheet.',
          },
          {
            id: 'pr-s5',
            text: 'Print the test page to confirm it works.',
          },
        ],
      },
    ],
    runs: [
      makeRun('pr-r1', 'pr-v1', 'Grandma', '2026-12-25T15:00:00Z', [
        { stepId: 'pr-s1', status: 'done', durationMs: 11200 },
        { stepId: 'pr-s2', status: 'done', durationMs: 9800 },
        {
          stepId: 'pr-s3',
          status: 'lost',
          durationMs: 48200,
          reason: 'cant-find',
          note: 'There are four icons on the printer and none of them say WPS.',
        },
        {
          stepId: 'pr-s4',
          status: 'lost',
          durationMs: 39400,
          reason: 'unclear',
          note: 'Which paper is the status sheet? It didn’t print anything.',
        },
        { stepId: 'pr-s5', status: 'done', durationMs: 8400 },
      ]),
      makeRun('pr-r2', 'pr-v1', 'Uncle Ken', '2026-12-25T16:15:00Z', [
        { stepId: 'pr-s1', status: 'done', durationMs: 8400 },
        { stepId: 'pr-s2', status: 'done', durationMs: 7900 },
        {
          stepId: 'pr-s3',
          status: 'lost',
          durationMs: 41600,
          reason: 'too-big',
          note: 'The router is in a different room — I can’t hold both buttons at once!',
        },
        { stepId: 'pr-s4', status: 'done', durationMs: 28100 }, // silent stall
        { stepId: 'pr-s5', status: 'done', durationMs: 7200 },
      ]),
      makeRun('pr-r3', 'pr-v1', 'Aunt Meena', '2026-12-26T10:30:00Z', [
        { stepId: 'pr-s1', status: 'done', durationMs: 9200 },
        { stepId: 'pr-s2', status: 'done', durationMs: 10500 },
        {
          stepId: 'pr-s3',
          status: 'dropped',
          durationMs: 53000,
          note: 'Accidentally unplugged the router while looking for the button.',
        },
      ], false),
      makeRun('pr-r4', 'pr-v1', 'Cousin Ravi', '2026-12-26T13:10:00Z', [
        { stepId: 'pr-s1', status: 'done', durationMs: 6900 },
        { stepId: 'pr-s2', status: 'done', durationMs: 6400 },
        {
          stepId: 'pr-s3',
          status: 'lost',
          durationMs: 26300,
          reason: 'broken',
          note: 'Router’s WPS button was disabled in settings, used Wi-Fi Direct instead.',
        },
        { stepId: 'pr-s4', status: 'done', durationMs: 16500 },
        { stepId: 'pr-s5', status: 'done', durationMs: 5800 },
      ]),
    ],
  },
];
