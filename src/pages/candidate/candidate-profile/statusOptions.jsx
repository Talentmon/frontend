// The candidate's status, as My CV's sidebar offers it (the candidate landing shows the same three).
// Icons per the 2026-12-15 CandCVSidebar2 design: search / inbox / moon.
export const STATUS_OPTIONS = [
  {
    key: 'active',
    tone: 'green',
    title: 'Actively looking',
    desc: 'Open to all companies',
    icon: (
      <>
        <circle cx="11" cy="11" r="6.5" />
        <path d="M20 20l-4.2-4.2" />
      </>
    ),
  },
  {
    key: 'open',
    tone: 'amber',
    title: 'Open to offers',
    desc: 'Employed, but listening',
    icon: (
      <>
        <path d="M3.5 13.5 6 5.5h12l2.5 8" />
        <path d="M3.5 13.5V19h17v-5.5h-5a3.5 3.5 0 0 1-7 0z" />
      </>
    ),
  },
  {
    key: 'off',
    tone: 'grey',
    title: 'Not interested',
    desc: 'Hidden from search',
    icon: <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />,
  },
];
