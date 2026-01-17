<div align="center">
<img src="./assets/soccer-field.png" width="175" alt="App Icon">

  <h1>Soccer Live</h1>
  <p>A Raycast Extension for Live Soccer Matches</p>

</div>

<br>

Soccer Live is a Raycast extension to track live soccer matches across all major European leagues. View real-time scores, match statistics, and detailed game information directly in Raycast.

## Features

- **Live Match Tracking**: Automatically fetches all currently running matches across multiple leagues
- **Multi-League Support**: 
  - English Premier League (EPL)
  - La Liga (Spain)
  - German Bundesliga
  - Italian Serie A
  - UEFA Champions League
- **League Dropdown**: Select a league from the dropdown menu to filter and view all live matches from that league
- **Search Functionality**: Search for matches by team name, abbreviation, match name, or league name
- **Organized Display**: View all matches grouped by league, or filter by a specific league
- **Detailed Statistics**: Click on any match to view comprehensive match statistics including:
  - Team statistics (possession, shots, passes, etc.)
  - Player leaders
  - Real-time match data
- **Persistent Selection**: Your selected league is saved and persists across sessions
- **Real-time Updates**: Scores and statistics update automatically

## How It Works

1. **Open the Command**: Launch "Soccer Live Matches" from Raycast
2. **Select a League** (Optional): Use the dropdown menu to filter matches by league, or leave it unselected to view all live matches
3. **Search for Matches**: Use the search bar to find specific matches or teams by name, abbreviation, or league
4. **View Results**: All live matches are displayed with current scores, grouped by league
5. **View Statistics**: Press Enter or click on any match to see detailed statistics

## Supported Leagues

- English Premier League (ENG.1)
- La Liga (ESP.1)
- German Bundesliga (GER.1)
- Italian Serie A (ITA.1)
- UEFA Champions League (uefa.champions)

## Requirements

- macOS
- Raycast application
- Internet connection

## Installation

1. Clone this repository
2. Open Raycast
3. Go to Extensions → Import Extension
4. Select this directory
5. The "Soccer Live Matches" command will be available

## Development

```bash
# Install dependencies
npm install

# Run in development mode
npm run dev

# Build for production
npm run build

# Lint code
npm run lint
```

## License

This project is licensed under the MIT License.
