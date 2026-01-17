import { Detail, Color, Icon, Action, ActionPanel } from "@raycast/api";
import getMatchStats from "../utils/getMatchStats";

interface MatchStatisticsProps {
  gameId: string;
  leagueCode: string;
  matchName: string;
  homeScore?: string;
  awayScore?: string;
}

const ProgressBar = (awayValue: string, homeValue: string) => {
  const a = parseFloat(awayValue.replace(/%/g, "")) || 0;
  const h = parseFloat(homeValue.replace(/%/g, "")) || 0;
  const total = a + h;
  if (total === 0) return "[░░░░░░░░░░]";

  const width = 10;
  const awayWidth = Math.round((a / total) * width);
  const homeWidth = width - awayWidth;

  return `[${"█".repeat(awayWidth)}${"░".repeat(homeWidth)}]`;
};

export default function MatchStatistics({
  gameId,
  leagueCode,
  matchName,
  homeScore: propHomeScore,
  awayScore: propAwayScore,
}: MatchStatisticsProps) {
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

  // Get scoring plays and group by team
  const awayGoals: Array<{ scorer: string; minute: string }> = [];
  const homeGoals: Array<{ scorer: string; minute: string }> = [];

  // Normalize and collect scoring plays from all potential locations
  const rawScoringPlays: any[] = [
    ...(statsData.header?.competitions?.[0]?.details?.filter(d => d.scoringPlay) || []),
    ...(statsData.scoringPlays || []),
    ...(statsData.plays?.scoring || []),
    ...(statsData.competitions?.[0]?.scoringPlays || [])
  ];

  // Deduplicate by a unique key (time + team + scorer) to avoid repeats if data is in multiple places
  const uniquePlays = new Map<string, any>();
  rawScoringPlays.forEach(play => {
    const teamId = play.team?.id || "";
    const minute = play.clock?.displayValue || play.period?.number || "";
    const scorerName = play.participants?.[0]?.athlete?.displayName ||
      play.athletesInvolved?.[0]?.athlete?.shortName ||
      play.athletesInvolved?.[0]?.athlete?.displayName ||
      play.text || "";
    const key = `${minute}-${teamId}-${scorerName}`;
    if (!uniquePlays.has(key)) {
      uniquePlays.set(key, play);
    }
  });

  uniquePlays.forEach((play) => {
    const scorer =
      play.participants?.[0]?.athlete?.displayName ||
      play.athletesInvolved?.[0]?.athlete?.shortName ||
      play.athletesInvolved?.[0]?.athlete?.displayName ||
      play.text?.split(" - ")?.[0] ||
      "Unknown";

    const minute = play.clock?.displayValue || (play.period?.number ? `${play.period.number}'` : "");
    const goalInfo = { scorer, minute: minute.trim() };

    const playTeamId = String(play.team?.id || "");
    const playTeamAbbr = play.team?.abbreviation?.toUpperCase();

    const awayId = String(awayTeam.team.id || "");
    const awayAbbr = awayTeam.team.abbreviation?.toUpperCase();
    const homeId = String(homeTeam.team.id || "");
    const homeAbbr = homeTeam.team.abbreviation?.toUpperCase();

    if ((playTeamId && playTeamId === awayId) || (playTeamAbbr && playTeamAbbr === awayAbbr)) {
      awayGoals.push(goalInfo);
    } else if ((playTeamId && playTeamId === homeId) || (playTeamAbbr && playTeamAbbr === homeAbbr)) {
      homeGoals.push(goalInfo);
    }
  });

  const awayGoalsStr = awayGoals.map((g) => `${g.scorer} ${g.minute}`).join(", ");
  const homeGoalsStr = homeGoals.map((g) => `${g.scorer} ${g.minute}`).join(", ");

  // Create header markdown
  let statsMarkdown = `| | | |\n`;
  statsMarkdown += `| :---: | :---: | :---: |\n`;
  statsMarkdown += `| **${awayTeam.team.displayName}** | **${awayScore} - ${homeScore}** | **${homeTeam.team.displayName}** |\n`;

  // Use a soccer ball if there are no goals to maintain the layout, or show the scorers
  statsMarkdown += `| ${awayGoalsStr} | ⚽ | ${homeGoalsStr} |\n\n`;
  statsMarkdown += `---\n\n`;

  statsMarkdown += `### 📊 Match Statistics\n\n`;
  statsMarkdown += `| | | |\n`;
  statsMarkdown += `| :--- | :---: | ---: |\n`;

  // Match up statistics by name
  const statMap = new Map<string, { away: string; home: string; displayName: string }>();

  awayStats.forEach((stat) => {
    statMap.set(stat.name, {
      away: stat.displayValue || "0",
      home: "0",
      displayName: stat.displayName || stat.name,
    });
  });

  homeStats.forEach((stat) => {
    if (!statMap.has(stat.name)) {
      statMap.set(stat.name, {
        away: "0",
        home: stat.displayValue || "0",
        displayName: stat.displayName || stat.name,
      });
    } else {
      const existing = statMap.get(stat.name)!;
      existing.home = stat.displayValue || "0";
      statMap.set(stat.name, existing);
    }
  });

  statMap.forEach((value) => {
    statsMarkdown += `| ${value.away} | **${value.displayName}** | ${value.home} |\n`;
  });

  return (
    <Detail
      markdown={statsMarkdown}
      metadata={
        <Detail.Metadata>
          <Detail.Metadata.Label title="Match Details" />
          <Detail.Metadata.Label title="Away" text={awayTeam.team.displayName} icon={awayTeam.team.logo} />
          <Detail.Metadata.Label title="Home" text={homeTeam.team.displayName} icon={homeTeam.team.logo} />
          <Detail.Metadata.Separator />
          {statsData.leaders &&
            statsData.leaders.map((leader, index) => {
              const teamLabel = index === 0 ? "Away Leaders" : "Home Leaders";
              return (
                <Detail.Metadata.TagList key={index} title={teamLabel}>
                  {leader.leaders?.slice(0, 3).map((category, catIndex) => {
                    const topLeader = category.leaders?.[0];
                    if (!topLeader) return null;
                    return (
                      <Detail.Metadata.TagList.Item
                        key={catIndex}
                        text={`${topLeader.athlete?.shortName}: ${topLeader.displayValue}`}
                        color={Color.Blue}
                      />
                    );
                  })}
                </Detail.Metadata.TagList>
              );
            })}
        </Detail.Metadata>
      }
      actions={
        <ActionPanel>
          <Action
            title="Refresh"
            icon={Icon.ArrowClockwise}
            onAction={statsRevalidate}
            shortcut={{ modifiers: ["cmd"], key: "r" }}
          />
          <Action.OpenInBrowser title="View on ESPN" url={`https://www.espn.com/soccer/match?gameId=${gameId}`} />
        </ActionPanel>
      }
    />
  );
}
