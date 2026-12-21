# QOL MJ 1.10.1 · PF2e

## Installation and GM settings

1. Close the world. Extract the module folder under the server’s user data folder. Check for `Data/modules/qol-mj/module.json`. When updating, replace the old folder and preserve the same module ID.
2. Restart Foundry, enable the module in your PF2e world, and reload all clients. Players do not need a separate download. Configure the module under **Configure Settings**.
3. All module settings use Foundry’s world scope. They apply to connected players and future logins. Normal players cannot override them with local preferences. Force Client Settings may stay enabled for other modules. It is optional here. Existing world keys are preserved. Old client values are ignored.
4. Under **Langue de l’interface / Interface language**, choose **Automatic** to follow each reader’s Foundry locale, or **Français** or **English** to use one language for everyone. Choose separately for each module. In automatic mode French locales use French and other locales use English. Accept Foundry’s client reload prompt. PF2e’s own dialogs, names and user text keep their original language. Some historical chat text and saved errors remain in their original language.

## Smart Compatibility Manager

As GM, open **QOL MJ → Smart Compatibility Manager** from the token controls. It shows active guards, potential overlaps, and declared dependencies of installed modules. **Check clients** compares the QOL version and world settings for each connected user and flags changes that require a reload. Clients that do not respond remain unverified.

When Toolbelt’s **Better Merchant** is enabled, QOL pauses its own trades and keeps access to merchant sheets and transaction history. Using a linked Toolbelt macro to post a Flurry action card skips QOL’s automatic Strikes for that card. The manual button remains available. The manager lists the existing guards for standalone Aid and Flurry modules and for Automated Action Tracker. It reads the relevant settings and leaves third-party settings under GM control.

## Flurry of Blows

Select the token and open **QOL MJ → Flurry of Blows** as GM. When Flurry was already used, is on cooldown, or it is another character’s turn, choose the Strikes and penalties and click **Force both Strikes (GM)**. An existing cooldown keeps its original expiry. In **Reactions**, use **Force (GM)** to allow an additional reaction when the counter is already spent.

- For an assigned character, target one or two visible opponents. No need to select your own token when it is unique. On the PF2e character sheet, open Actions and click **2 Strikes** beside Flurry of Blows. The QOL MJ menu also works. The GM selects the monk’s token to act on their behalf.
- The **Use Flurry from HUD or action cards** setting is on by default. A compatible public Flurry card from a HUD or macro rolls the Strikes if targets are already set. The sheet’s chat icon instead shares a card with a button. Private cards do not auto-roll. For a blind roll use manual Strikes. A macro that skips the native card must call QOL MJ or use its own automation. If another macro rolls Strikes, turn off automatic card handling to avoid duplicates.
- Select the unarmed Strikes if prompted. Review the previous attack count, especially after reconnecting. Each Strike advances the multiple attack penalty. Both ordinary hits against one target use a combined damage roll. Resolve special damage, concealment and conditional effects manually. Check chat before retrying an interrupted action. No automatic HP changes.
- Eligibility requires a monk with the feature, Monk’s Flurry or a qualifying archetype granting the action. The dedication alone does not qualify. In combat, Monk’s Flurry tracks its 1d4-round cooldown. A class monk has no such cooldown. Track other flourish actions and action costs at the table.
- Keep the old Monk Flurry, Aid Assist and PF2E Automated Action Tracker modules disabled to use the corresponding QOL MJ features. Those conflict guards remain in place. The v14 fix uses the current message visibility setting. Foundry 13 retains the older roll mode.

## Other tools

Use the die icon in token controls. Automatic layout uses token tools alone with PF2e HUD or Argon. The GM can require compact or full layout in all browsers.

- **Aid** lets you choose a visible creature in the helper’s PF2e alliance, a skill and a task. Prepare, react on the card, and have the ally roll once with the circumstance modifier. The GM can adjust the DC or result. Resolve private checks and special abilities manually.
- **Reactions** suggests opportunities based on movement and public messages. Check requirements and timing before using one. Reads explicit reaction use in chat and supported action counters. Mark anything without a detectable signal manually.
- **Rest and recovery** opens the native Treat Wounds and Repair actions. The GM records treated characters, Focus Points and ten minutes of time. Avoid advancing time twice through a separate camping tool.
- **Recall Knowledge** lets a player target an NPC and submit a question. The GM adjusts the DC, rolls privately, then shares the appropriate information.

Test on a copy of the world with one GM and one player. Chromium tests used simulated Foundry and PF2e APIs.

Recall Knowledge follows the GM’s Foundry dice setting and stays private to GMs. Native PF2e Strikes and checks follow the roller’s setting.

## Flight

Owned PCs and NPCs with an active Fly Speed get a **Flight** button in their token HUD. **Take off** sets native token elevation and records the starting elevation. **Land** restores it. The animated marker respects the browser’s reduced motion preference.

Roll attacks from the PF2e sheet. If a targeted attack is posted to chat and the tokens are at different elevations, QOL MJ shows a notice on the roller’s client. PF2e handles the roll, distance, range and its modifiers.


## Reaction tracking

QOL MJ reads explicit Toolbelt use and PF2e reaction rolls, including rolls launched through Workbench. Sharing a description alone does not spend a reaction. Toolbelt and Workbench do not expose reaction counters. When PF2E Automated Action Tracker is active, QOL MJ reads its combatant log and marks QOL MJ reaction messages for the tracker to count. Restore a tracked reaction in the tracker. QOL MJ also reads and updates the visible Argon PF2e reaction counter when the HUD is bound to the same actor.

### Shops

GMs create a merchant from **Quick actions → Shops** and manage stock on its PF2e sheet. In the shop, the GM selects a character and can set separate purchase and resale rates from 0 to 200%. At 100%, the item's listed price applies. The total is rounded down to the nearest copper piece.

The connected GM's client processes purchases and sales automatically. The shop window shows recent visible transactions with the character, quantity, total and result. Everyone at the table can also read the receipt in public chat. When a price has changed since it was displayed, the player can review the updated total before trying again.

### Hexploration

On a hex-grid map, the GM opens **Quick actions → Hexploration**, chooses the party token and sets the minutes per hex. The suggested starting value is 480 minutes. Adjust it for the party’s speed and terrain. Mouse and keyboard moves outside combat advance Foundry’s world clock for each hex traveled. Settings are saved per scene.

If you also use Kingdom Building, Camping & Weather, its manual **+1 hexploration activity** button also advances the clock. Use it for activities that haven't already been counted through movement.

### Wands

Use the button next to the wand on the sheet or choose **Quick actions → Wands**. A regular cast spends the charge through PF2e. At zero charges, **Overcharge** casts the spell and then rolls a DC 10 flat check with the caster’s Foundry dice settings. Success breaks the wand and it can be repaired. QOL MJ uses the standard thin wood values when the wand has no HP configured. Failure removes the wand from inventory and posts the result in chat.

A second overcharge on the same in-game date destroys the wand without casting the spell, even after repair. PF2e’s native rest recharges wands. Use **Resume overcharge** if the roll is interrupted. Split stacks so each wand has its own tracking.

### Downtime

In **Quick actions → Downtime**, the GM can schedule Learn a Spell and feat retraining. Actor owners can view their projects and private cards. Select one activity per character, record elapsed hours or days and choose whether to advance world time. Uncheck the world clock option if time was already recorded elsewhere.

- **Learn a Spell**. Enter the spell UUID, choose a spellbook or repertoire, set the DC and confirm access to a source. The module tracks the standard cost and one hour per rank. Once study is complete, the GM rolls a native PF2e check from the dashboard. Materials and spell acquisition follow the degree of success, and a failed attempt locks that spell until the next level.
- **Retrain a feat**. The GM confirms original-level prerequisites and optional fees. After seven days, resolve the project to pay any fee. Replace the feat through PF2e Toolbelt’s **Retrain Feats Button** or on the sheet, then confirm the replacement in QOL MJ.
- **Parallel crafting**. If Crafting QOL 1.1.0 or later is active, its projects are also selectable here. Use whole days when any crafting project is selected. The world clock advances once for the entire selection.

## License

The project's original code and documentation are licensed under the [GNU General Public License, version 3 only](LICENSE) (GPL-3.0-only).

### Shield Block on a Zone MJ card

With **Zone MJ 1.4.0**, a managed bomb damage card can offer **Announce in Zone MJ** to the primary target of a qualifying physical attack. The GM confirms Shield Block and applies damage once in the tracker. Other supported targeted damage rolls keep the direct QOL MJ workflow.
