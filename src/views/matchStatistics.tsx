import { Detail, Color, Icon, Action, ActionPanel } from "@raycast/api";
import getMatchStats from "../utils/getMatchStats";

interface MatchStatisticsProps {
  gameId: string;
  leagueCode: string;
  matchName: string;
  homeScore?: string;
  awayScore?: string;
}

export default function MatchStatistics({ gameId, leagueCode, matchName, homeScore: propHomeScore, awayScore: propAwayScore }: MatchStatisticsProps) {
  const { statsData, statsLoading, statsRevalidate } = getMatchStats(gameId, leagueCode);

  if (statsLoading) {
    return <Detail isLoading={true} markdown="Loading match statistics..." />;
  }

  if (!statsData) {
    return (
      <Detail
        markdown="## No Statistics Available\n\nStatistics for this match are not yet available."
        actions={
          <ActionPanel>
            <Action title="Refresh" icon={Icon.ArrowClockwise} onAction={statsRevalidate} />
          </ActionPanel>
        }
      />
    );
  }

  const homeTeam = statsData.boxscore?.teams?.[1];
  const awayTeam = statsData.boxscore?.teams?.[0];

  if (!homeTeam || !awayTeam) {
    return (
      <Detail
        markdown="## Statistics Not Available\n\nDetailed statistics for this match are not yet available."
        actions={
          <ActionPanel>
            <Action title="Refresh" icon={Icon.ArrowClockwise} onAction={statsRevalidate} />
          </ActionPanel>
        }
      />
    );
  }

  const homeStats = homeTeam.statistics || [];
  const awayStats = awayTeam.statistics || [];

  // Get score from props (passed from parent) or from competitions/boxscore as fallback
  const competition = statsData.competitions?.[0];
  const homeScore = propHomeScore || competition?.competitors?.[1]?.score || homeTeam.score || "0";
  const awayScore = propAwayScore || competition?.competitors?.[0]?.score || awayTeam.score || "0";

  // Get scoring plays
  const scoringPlays = statsData.plays?.scoring || [];

  // Create markdown content
  let statsMarkdown = `# ${matchName}\n\n`;

  // Display Score
  statsMarkdown += `## Score\n\n`;
  statsMarkdown += `### ${awayTeam.team.displayName} ${awayScore} - ${homeScore} ${homeTeam.team.displayName}\n\n`;

  // Display Goal Scorers
  if (scoringPlays.length > 0) {
    // Group goals by team
    const awayGoals: Array<{ scorer: string; minute: string }> = [];
    const homeGoals: Array<{ scorer: string; minute: string }> = [];

    scoringPlays.forEach((play) => {
      if (play.scoringPlay && play.athletesInvolved && play.athletesInvolved.length > 0) {
        const scorer = play.athletesInvolved[0]?.athlete?.shortName || play.athletesInvolved[0]?.athlete?.displayName || "Unknown";
        const minute = play.clock?.displayValue || `${play.period?.number || ""}'`;
        const goalInfo = { scorer, minute };

        // Match by team ID, abbreviation, or name
        const playTeamId = play.team?.id;
        const playTeamAbbr = play.team?.abbreviation;
        
        if (
          playTeamId === awayTeam.team.id ||
          playTeamAbbr === awayTeam.team.abbreviation
        ) {
          awayGoals.push(goalInfo);
        } else if (
          playTeamId === homeTeam.team.id ||
          playTeamAbbr === homeTeam.team.abbreviation
        ) {
          homeGoals.push(goalInfo);
        }
      }
    });

    // Display goal scorers
    if (awayGoals.length > 0 || homeGoals.length > 0) {
      statsMarkdown += `### Goal Scorers\n\n`;
      
      // Display away team scorers
      if (awayGoals.length > 0) {
        const awayScorers = awayGoals.map((goal) => `${goal.scorer} (${goal.minute})`).join(", ");
        statsMarkdown += `**${awayTeam.team.displayName}:** ${awayScorers}\n\n`;
      } else {
        statsMarkdown += `**${awayTeam.team.displayName}:** No goals\n\n`;
      }

      // Display home team scorers
      if (homeGoals.length > 0) {
        const homeScorers = homeGoals.map((goal) => `${goal.scorer} (${goal.minute})`).join(", ");
        statsMarkdown += `**${homeTeam.team.displayName}:** ${homeScorers}\n\n`;
      } else {
        statsMarkdown += `**${homeTeam.team.displayName}:** No goals\n\n`;
      }
    }
  }

  statsMarkdown += `---\n\n`;
  statsMarkdown += `## Match Statistics\n\n`;
  statsMarkdown += `| Statistic | ${awayTeam.team.abbreviation} | ${homeTeam.team.abbreviation} |\n`;
  statsMarkdown += `|-----------|${"---".repeat(awayTeam.team.abbreviation.length + 2)}|${"---".repeat(homeTeam.team.abbreviation.length + 2)}|\n`;

  // Match up statistics by name
  const statMap = new Map<string, { away: string; home: string }>();

  awayStats.forEach((stat) => {
    if (!statMap.has(stat.name)) {
      statMap.set(stat.name, { away: stat.displayValue || "0", home: "0" });
    } else {
      const existing = statMap.get(stat.name)!;
      existing.away = stat.displayValue || "0";
      statMap.set(stat.name, existing);
    }
  });

  homeStats.forEach((stat) => {
    if (!statMap.has(stat.name)) {
      statMap.set(stat.name, { away: "0", home: stat.displayValue || "0" });
    } else {
      const existing = statMap.get(stat.name)!;
      existing.home = stat.displayValue || "0";
      statMap.set(stat.name, existing);
    }
  });

  statMap.forEach((value, key) => {
    const statName = key.replace(/([A-Z])/g, " $1").trim();
    statsMarkdown += `| ${statName} | ${value.away} | ${value.home} |\n`;
  });

  // Add team leaders if available
  if (statsData.leaders && statsData.leaders.length > 0) {
    statsMarkdown += `\n## Team Leaders\n\n`;

    statsData.leaders.forEach((leader, index) => {
      const teamName = index === 0 ? awayTeam.team.displayName : homeTeam.team.displayName;
      statsMarkdown += `### ${teamName}\n\n`;

      leader.leaders?.forEach((category) => {
        const topLeader = category.leaders?.[0];
        if (topLeader) {
          const categoryName = category.leaders?.[0]?.displayValue
            ? Object.keys(category).find((k) => k !== "leaders") || "Leader"
            : "";
          statsMarkdown += `- **${categoryName || "Top Performer"}**: ${topLeader.athlete?.shortName || "N/A"} - ${topLeader.displayValue || "N/A"}\n`;
        }
      });
      statsMarkdown += `\n`;
    });
  }

  return (
    <Detail
      markdown={statsMarkdown}
      actions={
        <ActionPanel>
          <Action title="Refresh" icon={Icon.ArrowClockwise} onAction={statsRevalidate} shortcut={{ modifiers: ["cmd"], key: "r" }} />
          <Action.OpenInBrowser
            title="View on ESPN"
            url={`https://www.espn.com/soccer/match?gameId=${gameId}`}
          />
        </ActionPanel>
      }
    />
  );
}
