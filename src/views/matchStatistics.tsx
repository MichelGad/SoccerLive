import { Detail, Color, Icon, Action, ActionPanel } from "@raycast/api";
import getMatchStats from "../utils/getMatchStats";

interface MatchStatisticsProps {
  gameId: string;
  leagueCode: string;
  matchName: string;
  homeScore?: string;
  awayScore?: string;
}

export default function MatchStatistics({
  gameId,
  leagueCode,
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
  interface ScoringPlayData {
    team?: { id?: string; abbreviation?: string };
    clock?: { displayValue?: string };
    period?: { number?: number };
    participants?: Array<{ athlete?: { displayName?: string } }>;
    athletesInvolved?: Array<{ athlete?: { shortName?: string; displayName?: string } }>;
    text?: string;
  }

  const rawScoringPlays: ScoringPlayData[] = [
    ...(statsData.header?.competitions?.[0]?.details?.filter((d) => d.scoringPlay) || []),
    ...(statsData.scoringPlays || []),
    ...(statsData.plays?.scoring || []),
    ...(statsData.competitions?.[0]?.scoringPlays || []),
  ];

  // Deduplicate by a unique key (time + team + scorer) to avoid repeats if data is in multiple places
  const uniquePlays = new Map<string, ScoringPlayData>();
  rawScoringPlays.forEach((play) => {
    const teamId = play.team?.id || "";
    const minute = play.clock?.displayValue || play.period?.number || "";
    const scorerName =
      play.participants?.[0]?.athlete?.displayName ||
      play.athletesInvolved?.[0]?.athlete?.shortName ||
      play.athletesInvolved?.[0]?.athlete?.displayName ||
      play.text ||
      "";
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

  // Define stat categories and priorities
  type StatCategory = "offensive" | "defensive" | "possession" | "discipline" | "other";

  interface StatInfo {
    away: string;
    home: string;
    displayName: string;
    category: StatCategory;
    priority: number;
  }

  // Normalize stat names to clearer, more consistent display names
  const normalizeStatName = (statName: string, displayName: string): string => {
    const name = statName.toLowerCase();
    const display = displayName.toLowerCase();

    // Create a mapping for clearer names
    if (name.includes("goal") || display.includes("goal")) {
      return "Goals";
    }
    if (
      (name.includes("shot") || display.includes("shot")) &&
      (name.includes("on target") || display.includes("on target"))
    ) {
      return "Shots on Target";
    }
    if (name.includes("shot") || display.includes("shot")) {
      return "Total Shots";
    }
    if (name.includes("assist") || display.includes("assist")) {
      return "Assists";
    }
    if (name.includes("corner") || display.includes("corner")) {
      return "Corner Kicks";
    }
    if (name.includes("cross") || display.includes("cross")) {
      return "Crosses";
    }
    if (name.includes("offside") || display.includes("offside")) {
      return "Offsides";
    }
    if (name.includes("tackle") || display.includes("tackle")) {
      return "Tackles";
    }
    if (name.includes("intercept") || display.includes("intercept")) {
      return "Interceptions";
    }
    if (name.includes("clearance") || display.includes("clearance")) {
      return "Clearances";
    }
    if (name.includes("block") && (name.includes("shot") || display.includes("shot"))) {
      return "Blocked Shots";
    }
    if (name.includes("block") || display.includes("block")) {
      return "Blocks";
    }
    if (name.includes("save") || display.includes("save")) {
      return "Saves";
    }
    if (name.includes("foul") || display.includes("foul")) {
      return "Fouls";
    }
    if (name.includes("possession") || display.includes("possession")) {
      return "Possession";
    }
    if (
      (name.includes("pass") || display.includes("pass")) &&
      (name.includes("accuracy") || display.includes("accuracy"))
    ) {
      return "Pass Accuracy";
    }
    if (name.includes("pass") || display.includes("pass")) {
      return "Total Passes";
    }
    if (name.includes("yellow") || (name.includes("card") && display.includes("yellow"))) {
      return "Yellow Cards";
    }
    if (name.includes("red") || (name.includes("card") && display.includes("red"))) {
      return "Red Cards";
    }

    // For unknown stats, capitalize the display name properly
    return displayName
      .split(" ")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(" ");
  };

  // Map stat names to categories and priorities (lower number = higher priority)
  const getStatCategory = (statName: string, displayName: string): { category: StatCategory; priority: number } => {
    const name = statName.toLowerCase();
    const display = displayName.toLowerCase();

    // Offensive stats (most important)
    if (name.includes("goal") || display.includes("goal")) {
      return { category: "offensive", priority: 1 };
    }
    if (name.includes("shot") || display.includes("shot")) {
      if (name.includes("on target") || display.includes("on target")) {
        return { category: "offensive", priority: 2 };
      }
      return { category: "offensive", priority: 3 };
    }
    if (name.includes("assist") || display.includes("assist")) {
      return { category: "offensive", priority: 4 };
    }
    if (name.includes("corner") || display.includes("corner")) {
      return { category: "offensive", priority: 5 };
    }
    if (name.includes("cross") || display.includes("cross")) {
      return { category: "offensive", priority: 6 };
    }
    if (name.includes("offside") || display.includes("offside")) {
      return { category: "offensive", priority: 7 };
    }

    // Defensive stats
    if (name.includes("tackle") || display.includes("tackle")) {
      return { category: "defensive", priority: 1 };
    }
    if (name.includes("intercept") || display.includes("intercept")) {
      return { category: "defensive", priority: 2 };
    }
    if (name.includes("clearance") || display.includes("clearance")) {
      return { category: "defensive", priority: 3 };
    }
    if (name.includes("block") || display.includes("block")) {
      return { category: "defensive", priority: 4 };
    }
    if (name.includes("save") || display.includes("save")) {
      return { category: "defensive", priority: 5 };
    }
    if (name.includes("foul") || display.includes("foul")) {
      return { category: "defensive", priority: 6 };
    }

    // Possession stats
    if (name.includes("possession") || display.includes("possession")) {
      return { category: "possession", priority: 1 };
    }
    if (name.includes("pass") || display.includes("pass")) {
      if (name.includes("accuracy") || display.includes("accuracy")) {
        return { category: "possession", priority: 2 };
      }
      return { category: "possession", priority: 3 };
    }

    // Discipline stats
    if (name.includes("yellow") || display.includes("yellow") || (name.includes("card") && !name.includes("red"))) {
      return { category: "discipline", priority: 1 };
    }
    if (name.includes("red") || display.includes("red")) {
      return { category: "discipline", priority: 2 };
    }

    // Default to other category
    return { category: "other", priority: 99 };
  };

  // Match up statistics by name
  const statMap = new Map<string, StatInfo>();

  awayStats.forEach((stat) => {
    const rawDisplayName = stat.displayName || stat.name;
    const { category, priority } = getStatCategory(stat.name, rawDisplayName);
    const normalizedName = normalizeStatName(stat.name, rawDisplayName);
    statMap.set(stat.name, {
      away: stat.displayValue || "0",
      home: "0",
      displayName: normalizedName,
      category,
      priority,
    });
  });

  homeStats.forEach((stat) => {
    const rawDisplayName = stat.displayName || stat.name;
    if (!statMap.has(stat.name)) {
      const { category, priority } = getStatCategory(stat.name, rawDisplayName);
      const normalizedName = normalizeStatName(stat.name, rawDisplayName);
      statMap.set(stat.name, {
        away: "0",
        home: stat.displayValue || "0",
        displayName: normalizedName,
        category,
        priority,
      });
    } else {
      const existing = statMap.get(stat.name)!;
      existing.home = stat.displayValue || "0";
      statMap.set(stat.name, existing);
    }
  });

  // Group stats by category and sort by priority
  const categoryOrder: StatCategory[] = ["offensive", "defensive", "possession", "discipline", "other"];
  const categoryLabels: Record<StatCategory, string> = {
    offensive: "⚽ Offensive",
    defensive: "🛡️ Defensive",
    possession: "🎯 Possession",
    discipline: "📋 Discipline",
    other: "📊 Other",
  };

  categoryOrder.forEach((category) => {
    const categoryStats = Array.from(statMap.values())
      .filter((stat) => stat.category === category)
      .sort((a, b) => a.priority - b.priority);

    if (categoryStats.length > 0) {
      statsMarkdown += `\n#### ${categoryLabels[category]}\n\n`;
      statsMarkdown += `| | | |\n`;
      statsMarkdown += `| :--- | :---: | ---: |\n`;

      categoryStats.forEach((stat) => {
        statsMarkdown += `| ${stat.away} | **${stat.displayName}** | ${stat.home} |\n`;
      });
    }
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
          <Action.OpenInBrowser title="View on Espn" url={`https://www.espn.com/soccer/match?gameId=${gameId}`} />
        </ActionPanel>
      }
    />
  );
}
