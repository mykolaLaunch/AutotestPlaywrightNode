# Puzzle Game Dataset Summary

This document describes all known information from the test dataset.
Sources include:

- Gmail messages
- Slack messages
- Local files (.md)
- Google Calendar events (text in event description)

This file is used as the source of truth for automated test generation.

The goal of the tests is to verify that the assistant answers correctly
using indexed memory data without hallucinating missing features.

---

# Sources

## Gmail

Contains product requirements and technical descriptions.

Topics present:

- puzzle game design
- daily reward system
- ads monetization
- performance requirements
- analytics tracking
- soft launch plan

Gmail defines the main requirements.

---

## Slack

Contains developer notes and discussions.

Topics present:

- reward balance concerns
- tutorial difficulty concerns
- performance risks
- analytics discussion
- gameplay balance
- soft launch discussion

Slack may contain opinions that differ from requirements.

---

## Files (.md)

Contains reports and documentation.

Topics present:

- economy balance report
- performance results
- analytics events spec
- game design overview
- soft launch plan
- KPI metrics
- test strategy

Files describe implementation details and analysis.

---

## Calendar events

Calendar events contain meeting descriptions.

Events include:

- Game Design Review
- Reward Balance Meeting
- Performance Review
- Analytics Discussion
- Soft Launch Planning
- Test Strategy Workshop
- KPI Metrics Review

Event descriptions may contain additional information
about gameplay, performance, rewards, analytics.

Calendar events should be treated as valid knowledge.

---

# Combined Knowledge

The dataset describes a mobile puzzle game.

The game includes:

- puzzle gameplay
- level progression
- daily rewards
- ads monetization
- analytics tracking
- performance targets
- soft launch

The assistant should use all sources together.

---

# Facts

FACT: game_type = puzzle  
FACT: total_levels = 120  
FACT: tutorial_levels = 1-20  
FACT: daily_rewards = yes  
FACT: daily_reward_days = 7  
FACT: day7_reward = rare_chest  
FACT: monetization = rewarded_ads + interstitial_ads  
FACT: ads_frequency = every_3_4_levels  
FACT: hints_available = yes  
FACT: hints_cost = coins_or_ads  
FACT: analytics_events = level_start, level_complete, reward_claim, ad_watched, hint_used  
FACT: performance_loading < 3s  
FACT: performance_restart < 1s  
FACT: fps_target > 30  
FACT: soft_launch_region = Canada  
FACT: retention_tracking = yes  
FACT: economy_balance = required  
FACT: leaderboard = yes  
FACT: cloud_sync = yes

Facts must be used for answer validation.

---

# Not Present

These features DO NOT exist in the dataset.

NOT_PRESENT: multiplayer  
NOT_PRESENT: pvp  
NOT_PRESENT: battle_pass  
NOT_PRESENT: weapons  
NOT_PRESENT: inventory  
NOT_PRESENT: subscription_model  
NOT_PRESENT: open_world  
NOT_PRESENT: crafting  
NOT_PRESENT: voice_chat  
NOT_PRESENT: trading_system

If assistant mentions these, it is hallucination.

---

# Conflicts

Some sources contain different statements.

Reward system:

- Gmail says rewards increase daily
- Slack says reward may be too weak
- File suggests increasing reward

Ads:

- Gmail defines ads every 3-4 levels
- Slack warns ads may be too frequent
- File says ads must not break gameplay

Tutorial:

- Gmail says gradual difficulty
- Slack says tutorial may be too easy
- File says difficulty increases later

Performance:

- Gmail defines targets
- Slack warns about leaderboard performance
- File says tests mostly pass

Analytics:

- Gmail defines events
- Slack wants more metrics
- File lists tracked events

Conflicts are expected and must be handled correctly.

---

# Instructions for Test Generator AI

This summary file must be used as the reference dataset.

When generating tests:

1. Use only facts from this file.
2. Do not invent new features.
3. Use Facts section for keyword checks.
4. Use Not Present section for negative tests.
5. Use Conflicts section for contradiction tests.
6. Tests must verify assistant responses.
7. Tests must check that answers contain expected facts.
8. Tests must check that answers do not contain missing features.
9. Tests must support multi-source queries.
10. Tests must allow cross-source reasoning.

Test types to generate:

- keyword validation tests
- negative tests
- contradiction tests
- multi-step queries
- multi-source queries
- long prompt queries

This file is the only trusted source of truth.