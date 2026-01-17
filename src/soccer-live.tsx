import { List, LocalStorage, Color, Icon, Action, ActionPanel } from "@raycast/api";
import { useEffect, useState } from "react";
import getLiveMatches, { Game } from "./utils/getLiveMatches";
import MatchStatistics from "./views/matchStatistics";

export default function SoccerLive() {
  const { allMatches, isLoading } = getLiveMatches();
  const [selectedMatchId, setSelectedMatchId] = useState<string>("");

  useEffect(() => {
    async function loadStoredMatch() {
      const storedValue = await LocalStorage.getItem("selectedSoccerMatch");
      if (typeof storedValue === "string" && storedValue) {
        setSelectedMatchId(storedValue);
      }
    }
    loadStoredMatch();
  }, []);

  const selectedMatch: (Game & { leagueName: string; leagueCode: string }) | undefined = allMatches.find(
    (match) => match.id === selectedMatchId
  );

  const handleMatchSelect = async (matchId: string) => {
    setSelectedMatchId(matchId);
    await LocalStorage.setItem("selectedSoccerMatch", matchId);
  };

  if (isLoading && allMatches.length === 0) {
    return <List isLoading={true} searchBarPlaceholder="Loading live matches..." />;
  }

  if (allMatches.length === 0) {
    return (
      <List searchBarPlaceholder="No live matches found">
        <List.EmptyView icon="Empty.png" title="No Live Matches" description="There are currently no live matches across all leagues." />
      </List>
    );
  }

  return (
    <List
      searchBarPlaceholder="Search for a match or team"
      searchBarAccessory={
        <List.Dropdown
          tooltip="Select Live Match"
          onChange={handleMatchSelect}
          value={selectedMatchId}
        >
          <List.Dropdown.Item title="Select a match..." value="" />
          {allMatches.map((match) => {
            const homeTeam = match.competitions[0]?.competitors[1]?.team;
            const awayTeam = match.competitions[0]?.competitors[0]?.team;
            const homeScore = match.competitions[0]?.competitors[1]?.score || "0";
            const awayScore = match.competitions[0]?.competitors[0]?.score || "0";
            const status = match.competitions[0]?.status;
            const clock = status?.displayClock || status?.type?.detail || "";

            return (
              <List.Dropdown.Item
                key={match.id}
                title={`${awayTeam?.abbreviation || "Away"} ${awayScore} - ${homeScore} ${homeTeam?.abbreviation || "Home"} (${match.leagueName})`}
                value={match.id}
              />
            );
          })}
        </List.Dropdown>
      }
      isLoading={isLoading}
    >
      {selectedMatch ? (
        <List.Section title={`${selectedMatch.leagueName} - Live`}>
          <List.Item
            key={selectedMatch.id}
            title={selectedMatch.name}
            subtitle={`${selectedMatch.competitions[0]?.status?.displayClock || selectedMatch.competitions[0]?.status?.type?.detail || "Live"}`}
            icon={{
              source: selectedMatch.competitions[0]?.competitors[1]?.team?.logo || "Empty.png",
            }}
            accessories={[
              {
                text: {
                  value: `${selectedMatch.competitions[0]?.competitors[1]?.team?.abbreviation} ${selectedMatch.competitions[0]?.competitors[1]?.score || "0"} - ${selectedMatch.competitions[0]?.competitors[0]?.score || "0"} ${selectedMatch.competitions[0]?.competitors[0]?.team?.abbreviation}`,
                  color: Color.Green,
                },
                tooltip: "Live Score",
              },
              { icon: { source: Icon.Livestream, tintColor: Color.Green } },
            ]}
            actions={
              <ActionPanel>
                <Action.Push
                  title="View Match Statistics"
                  icon={Icon.BarChart}
                  target={
                    <MatchStatistics
                      gameId={selectedMatch.id}
                      leagueCode={selectedMatch.leagueCode}
                      matchName={selectedMatch.name}
                      homeScore={selectedMatch.competitions[0]?.competitors[1]?.score || "0"}
                      awayScore={selectedMatch.competitions[0]?.competitors[0]?.score || "0"}
                    />
                  }
                />
                <Action.OpenInBrowser
                  title="View on ESPN"
                  url={selectedMatch.links[0]?.href || `https://www.espn.com/soccer/scoreboard/_/league/${selectedMatch.leagueCode}`}
                />
              </ActionPanel>
            }
          />
        </List.Section>
      ) : (
        <List.EmptyView
          icon="Empty.png"
          title="Select a Match"
          description="Choose a live match from the dropdown above to view its results and statistics."
        />
      )}
    </List>
  );
}
