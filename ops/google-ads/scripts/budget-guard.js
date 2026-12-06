const SETTINGS = {
  customerId: "SET_EXPECTED_ACCOUNT_ID",
  currency: "USD",
  monthlyLimit: 1500,
  thresholds: [750, 1125, 1350, 1425],
  pauseAt: 1450,
  dryRun: true,
  allowedPauseIds: [],
};

function main() {
  const account = AdsApp.currentAccount();
  if (account.getCustomerId() !== SETTINGS.customerId ||
      account.getCurrencyCode() !== SETTINGS.currency) {
    throw new Error("Account or currency mismatch.");
  }

  const zone = account.getTimeZone();
  const now = new Date();
  const [year, month, day] = Utilities.formatDate(now, zone, "yyyy-MM-dd")
    .split("-").map(Number);
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const spend = account.getStatsFor("THIS_MONTH").getCost();
  const throughYesterday = new Date(Date.UTC(year, month - 1, day - 1));
  const isoDay = offset => new Date(throughYesterday.getTime() + offset * 86400000)
    .toISOString().slice(0, 10).replaceAll("-", "");
  const recentWeek = account.getStatsFor(isoDay(-6), isoDay(0)).getCost();
  const previousWeek = account.getStatsFor(isoDay(-13), isoDay(-7)).getCost();
  const weekOverWeek = previousWeek > 0 ? (recentWeek - previousWeek) / previousWeek : null;
  const campaignRows = [];
  const campaignsWithSpend = AdsApp.search(
    "SELECT campaign.id, campaign.name, campaign.status, metrics.cost_micros " +
    "FROM campaign WHERE segments.date DURING THIS_MONTH"
  );
  while (campaignsWithSpend.hasNext()) {
    const row = campaignsWithSpend.next();
    campaignRows.push({
      id: String(row.campaign.id), name: row.campaign.name,
      status: row.campaign.status, cost: Number(row.metrics.costMicros) / 1e6,
    });
  }
  const budgets = new Map();
  const enabled = AdsApp.search(
    "SELECT campaign_budget.resource_name, campaign_budget.amount_micros, " +
    "campaign_budget.total_amount_micros FROM campaign WHERE campaign.status = 'ENABLED'"
  );
  while (enabled.hasNext()) {
    const budget = enabled.next().campaignBudget;
    budgets.set(budget.resourceName, {
      daily: Number(budget.amountMicros || 0) / 1e6,
      total: Number(budget.totalAmountMicros || 0) / 1e6,
    });
  }
  const dailyBudget = Array.from(budgets.values()).reduce((sum, budget) => sum + budget.daily, 0);
  const monthToDatePace = SETTINGS.monthlyLimit * day / days;
  console.log(JSON.stringify({
    zone, spend, remaining: Math.max(0, SETTINGS.monthlyLimit - spend),
    monthToDatePace, projectedAtObservedPace: spend * days / day,
    aheadOfPace: spend > monthToDatePace, dailyBudget,
    recentWeek, previousWeek, weekOverWeek, accelerating: weekOverWeek === null ? recentWeek > 0 : weekOverWeek >= .25,
    configuredTotalBudgets: Array.from(budgets.values()).filter(budget => budget.total > 0),
    thresholdsCrossed: SETTINGS.thresholds.filter(limit => spend >= limit),
    safetyThresholdCrossed: spend >= SETTINGS.pauseAt, dryRun: SETTINGS.dryRun,
    campaignRows,
  }));

  if (SETTINGS.dryRun || AdsApp.getExecutionInfo().isPreview() || spend < SETTINGS.pauseAt) return;
  // A specific enabled Search campaign must be separately approved and allowlisted.
  for (const id of SETTINGS.allowedPauseIds) {
    if (!/^\d+$/.test(id)) throw new Error("Invalid allowlisted campaign ID.");
    const campaigns = AdsApp.campaigns().withIds([Number(id)])
      .withCondition("campaign.status = ENABLED")
      .withCondition("campaign.advertising_channel_type = SEARCH").get();
    while (campaigns.hasNext()) {
      const campaign = campaigns.next();
      campaign.pause();
      console.log(JSON.stringify({ action: "paused", id, spend, zone }));
    }
  }
}
