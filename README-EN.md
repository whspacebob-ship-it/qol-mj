# QOL MJ 1.4.0 · PF2e

## Installation and GM settings

1. Close the world. Extract the module folder under the server’s user data folder. Check for `Data/modules/qol-mj/module.json`. When updating, replace the old folder and preserve the same module ID.
2. Restart Foundry, enable the module in your PF2e world, and reload all clients. Players do not need a separate download. Configure the module under **Configure Settings**.
3. All module settings use Foundry’s world scope. They apply to connected players and future logins. Normal players cannot override them with local preferences. Force Client Settings may stay enabled for other modules. It is optional here. Existing world keys are preserved. Old client values are ignored.
4. Under **Langue de l’interface / Interface language**, choose **Automatic** to follow each reader’s Foundry locale, or **Français** or **English** to use one language for everyone. Choose separately for each module. In automatic mode French locales use French and other locales use English. Accept Foundry’s client reload prompt. PF2e’s own dialogs, names and user text keep their original language. Some historical chat text and saved errors remain in their original language.

## Flurry of Blows

- For an assigned character, target one or two visible opponents. No need to select your own token when it is unique. On the PF2e character sheet, open Actions and click **2 Strikes** beside Flurry of Blows. The QOL MJ menu also works. The GM selects the monk’s token to act on their behalf.
- The **Use Flurry from HUD or action cards** setting is on by default. A compatible public Flurry card from a HUD or macro rolls the Strikes if targets are already set. The sheet’s chat icon instead shares a card with a button. Private cards do not auto-roll. For a blind roll use manual Strikes. A macro that skips the native card must call QOL MJ or use its own automation. If another macro rolls Strikes, turn off automatic card handling to avoid duplicates.
- Select the unarmed Strikes if prompted. Review the previous attack count, especially after reconnecting. Each Strike advances the multiple attack penalty. Both ordinary hits against one target use a combined damage roll. Resolve special damage, concealment and conditional effects manually. Check chat before retrying an interrupted action. No automatic HP changes.
- Eligibility requires a monk with the feature, Monk’s Flurry or a qualifying archetype granting the action. The dedication alone does not qualify. In combat, Monk’s Flurry tracks its 1d4-round cooldown. A class monk has no such cooldown. Track other flourish actions and action costs at the table.
- Keep the old Monk Flurry, Aid Assist and PF2E Automated Action Tracker modules disabled to use the corresponding QOL MJ features. Those conflict guards remain in place. The v14 fix uses the current message visibility setting. Foundry 13 retains the older roll mode.

## Other tools

Use the die icon in token controls. Automatic layout uses token tools alone with PF2e HUD or Argon. The GM can require compact or full layout in all browsers.

- **Aid** lets you choose an ally, skill and task. Prepare, react on the card, and have the ally roll once with the circumstance modifier. The GM can adjust the DC or result. Resolve private checks and special abilities manually.
- **Reactions** suggests opportunities based on movement and public messages. Check requirements and timing before using one. Mark reactions taken outside QOL MJ manually.
- **Rest and recovery** opens the native Treat Wounds and Repair actions. The GM records treated characters, Focus Points and ten minutes of time. Avoid advancing time twice through a separate camping tool.
- **Recall Knowledge** lets a player target an NPC and submit a question. The GM adjusts the DC, rolls privately, then shares the appropriate information.

Test on a copy of the world with one GM and one player. Chromium tests used simulated Foundry and PF2e APIs.

Recall Knowledge follows the GM’s Foundry dice setting and stays private to GMs. Native PF2e Strikes and checks follow the roller’s setting.

## Flight

Owned PCs and NPCs with an active Fly Speed get a **Flight** button in their token HUD. Open Flight from the QOL MJ menu to check distance and range. Target a visible token to see its distance and elevation difference. Pick a Strike for a range preview. **Take off** sets native token elevation and records the starting elevation. **Land** restores it. The animated marker respects the browser’s reduced motion preference.

PF2e measures distance and handles ranged Strike increments and penalties. QOL MJ uses the system’s measurement and adds an out-of-reach confirmation for its Flurry of Blows and reaction Strikes when the elevations differ. The elevation controls do not spend Fly actions or track the movement allowance for the turn.
