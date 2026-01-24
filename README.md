# The Daily Game

A modern web application featuring daily brain training puzzles. Challenge yourself with Wordle, Hangman, Scramble, and Punchline - all with fresh content every day!

## 🎮 Features

- **Daily Puzzles**: New challenges refresh every midnight
- **Four Engaging Games**:
  - **Wordle** - Guess the secret 5-letter word in 6 tries with color-coded feedback
  - **Hangman** - Solve the hidden word by guessing letters one by one
  - **Scramble** - Rearrange shuffled tiles to reveal the hidden word
  - **Punchline** - Match dad joke setups with their punchlines
- **Progress Tracking**: Detailed statistics and streak tracking across all games
- **Responsive Design**: Optimized for desktop, tablet, and mobile devices
- **Dark Mode**: Built-in theme switching with smooth transitions
- **Local Storage**: Your progress is automatically saved and persists between sessions
- **Enhanced UI**: Consistent card layouts, hover animations, and improved accessibility

## 🚀 Tech Stack

- **Frontend**: React 19 with TypeScript
- **Routing**: TanStack Router with file-based routing
- **Styling**: Tailwind CSS v4 with shadcn/ui components
- **Build Tool**: Vite
- **State Management**: React hooks with local persistence
- **Storage**: IndexedDB via idb-keyval

## 📦 Installation

1. Clone the repository:

```bash
git clone https://github.com/lloydlobo/the-daily-game.git
cd the-daily-game
```

2. Install dependencies:

```bash
npm install
```

3. Start the development server:

```bash
npm run dev
```

4. Open your browser and navigate to `http://localhost:5173`

## 🛠️ Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run build:relaxed` - Build with relaxed TypeScript checks
- `npm run lint` - Run ESLint
- `npm run preview` - Preview production build

## 🎯 How to Play

### Wordle

- You have 6 attempts to guess a 5-letter word
- After each guess, tiles show color clues:
  - 🟩 Green: Letter is correct and in the right position
  - 🟨 Yellow: Letter is in the word but wrong position
  - ⬜ Gray: Letter is not in the word

### Hangman

- Guess letters one by one to reveal the hidden word
- You have limited incorrect guesses before the game ends
- Track your progress with the visual hangman display

### Scramble

- Rearrange shuffled letter tiles to form the correct word
- Click tiles to select/deselect them
- Submit your answer when you think you've solved it

### Punchline

- Read dad joke setups on the left
- Match them with the correct punchlines on the right
- Test your comedy knowledge!

## 📊 Statistics & Progress

- Track your daily completion status
- Monitor streaks across all games
- View detailed performance statistics
- Progress is automatically saved locally

## 🌙 Theme Support

The app includes built-in dark mode support:

- Toggle between light and dark themes
- Your preference is saved automatically
- Smooth transitions between themes

## 📱 Responsive Design

- Mobile-first design approach with touch-friendly interactions
- Adaptive grid layouts that scale from mobile to 4K displays
- Consistent card heights and hover states across all screen sizes
- Optimized typography and spacing for each device category
- Enhanced accessibility with proper contrast ratios and focus states

## 🔧 Development

### Project Structure

```
src/
├── components/          # Reusable UI components
├── games/              # Game-specific logic and registry
├── hooks/              # Custom React hooks
├── routes/             # File-based routing with TanStack Router
├── data/               # Static data and word lists
└── utils/              # Utility functions
```

### Adding New Games

1. Create game component in `src/routes/games/`
2. Add game to registry in `src/games/registry.ts`
3. Implement game logic and state management
4. Add persistence and statistics tracking

### Code Style & Quality

- **ESLint**: Comprehensive linting with React and TypeScript rules
- **Prettier**: Consistent code formatting with Tailwind CSS plugin
- **TypeScript**: Strict type checking for better code reliability
- **Component Architecture**: Reusable UI components with shadcn/ui design system
- **State Management**: Custom hooks for game logic and persistence
- **File-based Routing**: TanStack Router for clean, type-safe navigation

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Inspired by popular daily puzzle games
- Built with modern web technologies
- Icons from [Lucide React](https://lucide.dev/)
- UI components from [shadcn/ui](https://ui.shadcn.com/)

## 🌐 Live Demo

Check out the live version at [the-daily-game.netlify.app](https://the-daily-game.netlify.app)

## 🔄 Recent Updates

- **UI Improvements**: Enhanced responsive grid layouts and card consistency
- **Better Animations**: Smoother hover states and transitions across all games
- **Input Styling**: Standardized text inputs with improved placeholder styling
- **Homepage Refresh**: Updated content to accurately reflect the current game selection
- **Code Quality**: Improved variable naming and import organization

---

**Ready to train your brain?** Start playing now and build your daily streak! 🧠✨
