import { useFetch } from "@raycast/utils";
import { useMemo } from "react";

interface Competitor {
  team: {
    abbreviation: string;
    displayName: string;
    logo: string;
    id: string;
  };
  score: string;
}

interface Status {
  type: {
    state: string;
    detail?: string;
  };
  displayClock?: string;
}

interface Competition {
  competitors: Competitor[];
  status: Status;
  league: {
    abbreviation: string;
    name: string;
  };
}

export interface Game {
  id: string;
  name: string;
  date: string;
  competitions: Competition[];
  links: { href: string }[];
  leagueName?: string;
  leagueCode?: string;
}

interface Response {
  events: Game[];
}

const SOCCER_LEAGUES = [
  { code: "ENG.1", name: "Premier League" },
  { code: "ESP.1", name: "La Liga" },
  { code: "GER.1", name: "Bundesliga" },
  { code: "ITA.1", name: "Serie A" },
  { code: "uefa.champions", name: "Champions League" },
];

export default function getLiveMatches() {
  // Fetch all leagues in parallel
  const eplData = useFetch<Response>("https://site.api.espn.com/apis/site/v2/sports/soccer/ENG.1/scoreboard?dates=");
  const laLigaData = useFetch<Response>("https://site.api.espn.com/apis/site/v2/sports/soccer/ESP.1/scoreboard?dates=");
  const bundesligaData = useFetch<Response>(
    "https://site.api.espn.com/apis/site/v2/sports/soccer/GER.1/scoreboard?dates=",
  );
  const serieAData = useFetch<Response>("https://site.api.espn.com/apis/site/v2/sports/soccer/ITA.1/scoreboard?dates=");
  const uefaData = useFetch<Response>(
    "https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.champions/scoreboard?dates=",
  );

  const allData = [
    { data: eplData, league: SOCCER_LEAGUES[0] },
    { data: laLigaData, league: SOCCER_LEAGUES[1] },
    { data: bundesligaData, league: SOCCER_LEAGUES[2] },
    { data: serieAData, league: SOCCER_LEAGUES[3] },
    { data: uefaData, league: SOCCER_LEAGUES[4] },
  ];

  const { allMatches, isLoading } = useMemo(() => {
    const matches: Array<Game & { leagueName: string; leagueCode: string }> = [];
    let loading = false;

    allData.forEach(({ data, league }) => {
      if (data.isLoading) loading = true;

      if (data.data?.events) {
        data.data.events.forEach((event) => {
          // Only include live/running matches (state === "in")
          if (event.competitions?.[0]?.status?.type?.state === "in") {
            matches.push({
              ...event,
              leagueName: league.name,
              leagueCode: league.code,
            });
          }
        });
      }
    });

    return { allMatches: matches, isLoading: loading };
  }, [
    eplData.data,
    eplData.isLoading,
    laLigaData.data,
    laLigaData.isLoading,
    bundesligaData.data,
    bundesligaData.isLoading,
    serieAData.data,
    serieAData.isLoading,
    uefaData.data,
    uefaData.isLoading,
  ]);

  return { allMatches, isLoading };
}
