import { useFetch } from "@raycast/utils";

interface Statistic {
  name: string;
  displayName: string;
  displayValue: string;
}

interface Team {
  id: string;
  displayName: string;
  abbreviation: string;
  logo: string;
}

interface BoxscoreTeam {
  team: Team;
  statistics: Statistic[];
}

interface Boxscore {
  teams: BoxscoreTeam[];
}

interface Leader {
  team: Team;
  leaders: Array<{
    leaders: Array<{
      athlete: {
        id: string;
        shortName: string;
        headshot?: { href: string };
      };
      displayValue: string;
    }>;
  }>;
}

interface MatchSummary {
  boxscore: Boxscore;
  leaders: Leader[];
}

export default function getMatchStats(gameId: string, leagueCode: string) {
  const {
    isLoading: statsLoading,
    data: statsData,
    revalidate: statsRevalidate,
  } = useFetch<MatchSummary>(
    `https://site.web.api.espn.com/apis/site/v2/sports/soccer/${leagueCode}/summary?event=${gameId}`
  );

  return { statsData, statsLoading, statsRevalidate };
}
