import { List, LocalStorage, Color, Icon, Action, ActionPanel } from "@raycast/api";
import { useEffect, useState } from "react";
import { getFavoriteTeams, removeFavoriteTeam } from "../utils/favoriteTeams";
import getSchedule from "../utils/getSchedule";
import TeamStandingsView from "./favoriteTeamStandings";
import TeamNewsView from "./favoriteTeamNews";

interface FavoriteTeam {
  id: string;
  name: string;
  leagueCode: string;
  leagueName: string;
  logo?: string;
}

interface Game {
  id: string;
  name: string;
  date: string;
  competitions: Array<{
    competitors: Array<{
      team: {
        id: string;
        displayName: string;
        abbreviation: string;
        logo: string;
      };
      score: string;
    }>;
    status: {
      type: {
        state: string;
        detail?: string;
      };
      displayClock?: string;
    };
  }>;
  links: { href: string }[];
}

export default function FavoriteTeamsDashboard() {
  const [favoriteTeams, setFavoriteTeams] = useState<Awaited<ReturnType<typeof getFavoriteTeams>>>([]);
  const [selectedView, setSelectedView] = useState("Upcoming Games");

  // Call all hooks at top level BEFORE any conditional returns - fetch schedules for all leagues
  const engSchedule = getSchedule("ENG.1");
  const espSchedule = getSchedule("ESP.1");
  const gerSchedule = getSchedule("GER.1");
  const itaSchedule = getSchedule("ITA.1");
  const uefaSchedule = getSchedule("uefa.champions");

  useEffect(() => {
    async function loadFavoriteTeams() {
      const teams = await getFavoriteTeams();
      setFavoriteTeams(teams);
    }
    loadFavoriteTeams();
  }, []);

  const handleViewChange = async (view: string) => {
    setSelectedView(view);
    await LocalStorage.setItem("favoriteTeamsView", view);
  };

  useEffect(() => {
    async function loadStoredView() {
      const storedValue = await LocalStorage.getItem("favoriteTeamsView");
      if (typeof storedValue === "string") {
        setSelectedView(storedValue);
      }
    }
    loadStoredView();
  }, []);

  if (favoriteTeams.length === 0) {
    return (
      <List
        searchBarAccessory={
          <List.Dropdown tooltip="View Type" onChange={handleViewChange} value={selectedView}>
            <List.Dropdown.Item title="Upcoming Games" value="Upcoming Games" />
            <List.Dropdown.Item title="Recent Games" value="Recent Games" />
            <List.Dropdown.Item title="Standings" value="Standings" />
            <List.Dropdown.Item title="News" value="News" />
          </List.Dropdown>
        }
      >
        <List.EmptyView
          icon="soccer-field.png"
          title="No Favorite Teams"
          description="Add teams to your favorites from the Standings view to see them here."
        />
      </List>
    );
  }

  const schedulesByLeague = {
    "ENG.1": engSchedule,
    "ESP.1": espSchedule,
    "GER.1": gerSchedule,
    "ITA.1": itaSchedule,
    "uefa.champions": uefaSchedule,
  };

  const allGames: Array<Game & { team: FavoriteTeam }> = [];
  favoriteTeams.forEach((team) => {
    const scheduleData = schedulesByLeague[team.leagueCode]?.scheduleData;
    if (scheduleData?.events) {
      scheduleData.events.forEach((game) => {
        const isTeamInGame = game.competitions?.[0]?.competitors?.some(
          (comp) => comp.team.id === team.id
        );
        if (isTeamInGame) {
          allGames.push({ ...game, team });
        }
      });
    }
  });

  // Sort games by date
  allGames.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const now = new Date();
  const upcomingGames = allGames.filter((game) => new Date(game.date) > now);
  const recentGames = allGames.filter((game) => new Date(game.date) <= now).reverse();

  const renderGameItem = (game: Game & { team: FavoriteTeam }, isUpcoming: boolean) => {
    const competition = game.competitions?.[0];
    const homeTeam = competition?.competitors?.[1];
    const awayTeam = competition?.competitors?.[0];
    const status = competition?.status;
    const isLive = status?.type?.state === "in";
    const gameDate = new Date(game.date);
    const gameTime = gameDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const gameDay = gameDate.toLocaleDateString([], { dateStyle: "medium" });

    const homeScore = homeTeam?.score || "0";
    const awayScore = awayTeam?.score || "0";
    const clock = status?.displayClock || status?.type?.detail || "";

    return (
      <List.Item
        key={`${game.id}-${game.team.id}`}
        title={game.name}
        subtitle={`${game.team.leagueName} • ${gameDay} ${gameTime}`}
        icon={{
          source: homeTeam?.team?.logo || "soccer-field.png",
        }}
        accessories={[
          {
            text: isLive
              ? `LIVE: ${awayTeam?.team?.abbreviation} ${awayScore} - ${homeScore} ${homeTeam?.team?.abbreviation} ${clock}`
              : isUpcoming
              ? `Scheduled: ${gameTime}`
              : `Final: ${awayTeam?.team?.abbreviation} ${awayScore} - ${homeScore} ${homeTeam?.team?.abbreviation}`,
            color: isLive ? Color.Green : Color.SecondaryText,
          },
          ...(isLive ? [{ icon: { source: Icon.Livestream, tintColor: Color.Green } }] : []),
        ]}
        actions={
          <ActionPanel>
            <Action.OpenInBrowser
              title="View on ESPN"
              url={game.links?.[0]?.href || `https://www.espn.com/soccer/scoreboard/_/league/${game.team.leagueCode}`}
            />
          </ActionPanel>
        }
      />
    );
  };

  const dropdown = (
    <List.Dropdown tooltip="View Type" onChange={handleViewChange} value={selectedView}>
      <List.Dropdown.Item title="Upcoming Games" value="Upcoming Games" />
      <List.Dropdown.Item title="Recent Games" value="Recent Games" />
      <List.Dropdown.Item title="Standings" value="Standings" />
      <List.Dropdown.Item title="News" value="News" />
    </List.Dropdown>
  );

  if (selectedView === "Upcoming Games") {
    return (
      <List searchBarPlaceholder="Search for a game" searchBarAccessory={dropdown} filtering={true}>
        {favoriteTeams.map((team) => {
          const teamUpcomingGames = upcomingGames.filter((g) => g.team.id === team.id);
          return (
            <List.Section key={team.id} title={`${team.name} (${team.leagueName})`}>
              {teamUpcomingGames.length > 0 ? (
                teamUpcomingGames.map((game) => renderGameItem(game, true))
              ) : (
                <List.Item
                  title="No Upcoming Games"
                  icon="soccer-field.png"
                  subtitle="No scheduled games for this team"
                />
              )}
            </List.Section>
          );
        })}
      </List>
    );
  }

  if (selectedView === "Recent Games") {
    return (
      <List searchBarPlaceholder="Search for a game" searchBarAccessory={dropdown} filtering={true}>
        {favoriteTeams.map((team) => {
          const teamRecentGames = recentGames.filter((g) => g.team.id === team.id);
          return (
            <List.Section key={team.id} title={`${team.name} (${team.leagueName})`}>
              {teamRecentGames.length > 0 ? (
                teamRecentGames.map((game) => renderGameItem(game, false))
              ) : (
                <List.Item
                  title="No Recent Games"
                  icon="soccer-field.png"
                  subtitle="No recent games for this team"
                />
              )}
            </List.Section>
          );
        })}
      </List>
    );
  }

  if (selectedView === "Standings") {
    return <TeamStandingsView favoriteTeams={favoriteTeams} setFavoriteTeams={setFavoriteTeams} dropdown={dropdown} />;
  }

  // News view
  return <TeamNewsView favoriteTeams={favoriteTeams} dropdown={dropdown} />;
}
