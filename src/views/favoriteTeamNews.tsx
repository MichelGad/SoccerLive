import { List, Action, ActionPanel } from "@raycast/api";
import { useMemo } from "react";
import { FavoriteTeam } from "../utils/favoriteTeams";
import getNews from "../utils/getNews";

interface Props {
  favoriteTeams: FavoriteTeam[];
  dropdown: JSX.Element;
}

export default function TeamNewsView({ favoriteTeams, dropdown }: Props) {
  // Call all hooks at top level - fetch news for each league
  const engNews = getNews("ENG.1");
  const espNews = getNews("ESP.1");
  const gerNews = getNews("GER.1");
  const itaNews = getNews("ITA.1");
  const uefaNews = getNews("uefa.champions");

  const newsByLeague = useMemo(() => {
    return {
      "ENG.1": engNews,
      "ESP.1": espNews,
      "GER.1": gerNews,
      "ITA.1": itaNews,
      "uefa.champions": uefaNews,
    };
  }, [engNews.articleData, espNews.articleData, gerNews.articleData, itaNews.articleData, uefaNews.articleData]);

  return (
    <List searchBarPlaceholder="Search for an article" searchBarAccessory={dropdown} filtering={true}>
      {favoriteTeams.map((team) => {
        const { articleData, articleLoading } = newsByLeague[team.leagueCode] || {
          articleData: null,
          articleLoading: false,
        };
        const articles = articleData?.articles || [];

        return (
          <List.Section key={team.id} title={`${team.name} (${team.leagueName}) - News`}>
            {articleLoading ? (
              <List.Item title="Loading..." icon="soccer-field.png" />
            ) : articles.length > 0 ? (
              articles.slice(0, 10).map((article, index) => {
                const articleDate = new Date(article.published).toLocaleDateString([], {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                });

                return (
                  <List.Item
                    key={article.id || index}
                    title={article.headline}
                    subtitle={articleDate}
                    keywords={[
                      article.headline,
                      article.description || "",
                      team.name,
                      team.leagueName,
                      team.leagueCode,
                      articleDate,
                    ]}
                    icon={{
                      source:
                        article.images?.[0]?.url ||
                        team.logo ||
                        `https://a.espncdn.com/combiner/i?img=/i/teamlogos/leagues/500/${team.leagueCode}.png&w=100&h=100&transparent=true`,
                    }}
                    actions={
                      <ActionPanel>
                        <Action.OpenInBrowser
                          title="Read Article on Espn"
                          url={article.links?.web?.href || `https://www.espn.com/soccer/${team.leagueCode}`}
                        />
                      </ActionPanel>
                    }
                  />
                );
              })
            ) : (
              <List.Item title="No News Available" icon="soccer-field.png" />
            )}
          </List.Section>
        );
      })}
    </List>
  );
}
