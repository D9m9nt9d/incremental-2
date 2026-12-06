# Website incremental game
is a project i made using Vite, React, TypeScript, TailWind. Published it with github pages (Github actions).

### How to play:
Open the game [website](https://d9m9nt9d.github.io/incremental-2/).<br/>
On the left side you should see your currencies, like 
<img height="20px" src="src/assets/images/money.svg" alt="Money icon" align="absmiddle"/>money,
<img height="20px" src="src/assets/images/crystal.svg" alt="Crystal icon" align="absmiddle"/>crystals
or <img height="20px" src="src/assets/images/xp.svg" alt="XP icon" align="absmiddle"/>XP.
<br/><br/>
<img height="240px" src="https://github.com/user-attachments/assets/60ce07ca-3cfe-4a96-81b9-b1c31c466118" alt="Image of the left side of the website"/>
<br/><br/>
In the middle you should see upgrades, the main part of the game
<br/><br/>
<img height="240px" src="src/assets/showcase/gs-middle.png" alt="Image of the middle of the website"/>
<br/><br/>
you buy those upgrades to boost your currencies gain, like every incremental game.
<br/><br/>

> [!NOTE]
> To buy an upgrade click the lowest rectangle where the cost is displayed.<br/><br/>
> <img height="200px" src="src/assets/showcase/gs-upg.webp" alt="Image of an upgrade"/>

> [!TIP]
> Right click (long click on mobile) to buy maximum amount of levels you can afford.<br/>

> [!Important]
> Right click (long click on mobile) the "Basic" category on the right sidebar to open the testing menu.<br/><br/>
> <img width="200px" alt="image" src="https://github.com/user-attachments/assets/786cbe2c-10d2-4598-aa64-9538cb2af223" />

<br/>
P.S: Its my first time using Vite, React and tailwind.
<br/>

### How it works:
Currencies is a dictionary where each key is the currency name and the value is the currency properties.<br/>
All currencies have:
- Icon: image of the currency
- ClassName: style of the currency
- Base: How much should currency increment when addCurrency is called
- Multis: Multiplies the base
- ActiveMultis: Also multiplies the base, the difference is that Multis is a single number, while ActiveMultis is a dictionary where each key is a string and each value is a constantly changing number
- Per: Base multiplied by Multis
- Value: How much of this currency you currently have

<br/>

Upgrades is a dictionary where each key is the id and value is the upgrade properties.<br/>
Each upgrade has:
- Label
- Requirements
- Levels

<br/>

Each level can have:
- Description
- Cost
- CostLabel: optional, overrides cost
- Check: optional, function that returns true or false, and if its false you can't buy the upgrade
- OnBought: required function that has two parameters: loaded and level. Loaded is true if the upgrade wasn't bought but reloaded (for example when you reload the page).
- OnRemoved: required function that has one parameter: level.
