/* Melody Bar & Grill menu data: ONE place for the menu items + prices, drinks, seasonal specials and the happy-hour
   card. Used by the guest app (demo/melody-lax/index.html) and by Christian HQ › 💲 Prices & specials (the manager/owner
   editor), so both always list the same items.
   - Prices here are the menu's own prices (from Melody's Toast in-house menus, 2026-12-09: Main Menu, Bar, Taco Tuesday).
   - Owners / Melody Management change a price, special or the happy-hour lines in Christian HQ. That is saved on the
     backend (Code.gs, Script Property MENU) and laid over these values by demo/christian-live.js (SSAI_CHRISTIAN.applyMenu).
     Edit THIS file only to add / remove items or to fold saved changes back in.
   - Food: [name, price, description, image key, effect]  effect: steam | herbs | none. Image key "" = no picture yet (card shows text only;
     Christian HQ lists it under menu fixes so a real photo can be added there).
   - A food category with day:"Tue" + only:"Tuesdays only" is sold in the restaurant on that day only (Taco Tuesday, printed menu
     2026-11-11): the guest app shows it every day but only lets guests add it that day, and online pickup ordering leaves it out.
   - Drinks: [name, price, description, image key, pour color] (featured cards). bar: [group, [[item, price text]]] = the full bar price list.
   - Specials: SAMPLES built from the real menu (no prices invented). See demo/specials.js for the fields. */
window.SSAI_MENU = window.SSAI_MENU || {};
window.SSAI_MENU["melody-bar-grill"] = {
food: [
 {id:"starters",name:"Starters",items:[
  ["Lemon Pepper Wings",16.00,"Crispy wings dusted in lemon pepper. Ranch or buffalo on the side.","wings","herbs"],
  ["Avocado Toast",13.00,"Vine ripened avocados on sourdough with micro greens, tomato, olive oil, sea salt, lemon and a pinch of cayenne pepper.","avocado-toast","none"],
  ["BBQ Rib Grilled Cheese Bites",15.00,"Melted jack and cheddar cheese with bbq baby back rib meat on grilled sourdough.","rib-grilled-cheese","steam"],
  ["Buttermilk Chicken Strips & Fries",16.00,"Chicken breast dipped in buttermilk breading and fried. Served with ranch and bbq dipping sauce.","chicken-strips","steam"],
  ["Chicken Pot Stickers",15.00,"Made with free range chicken, cabbage and garlic. Served with honey soy dipping sauce.","potstickers","steam"],
  ["Fried Green Beans",13.00,"Hand battered green beans served with ranch and spicy aioli.","green-beans","steam"],
  ["Fried Shrimp",18.25,"Southern spice blend, breaded and fried.","fried-shrimp","herbs"],
  ["Jalapeno Calamari",16.00,"Lemon pepper breaded squid and jalapeno pieces lightly fried. Cocktail sauce & spicy aioli.","calamari","herbs"],
  ["Lettuce Wraps",16.00,"Seasoned umami chicken, water chestnuts, onions, peanuts and cilantro.","lettuce-wraps","none"],
  ["Baby Back Ribs & Fries",21.50,"Slow cooked baby back ribs slathered in our house-made bourbon BBQ sauce.","ribs","steam"],
  ["Elvis Wings",17.25,"","","none"],
  ["Fish & Chips",22.00,"","","none"],
  ["Cali Cauliflower",14.00,"","","none"],
  ["Chips de Guacamole",10.00,"","","none"],
  ["Chips de Salsa",6.00,"","","none"],
  ["Tater Tots",6.75,"","","none"]]},
 {id:"mac",name:"Mac & Cheese",note:"Fusilli in a creamy cheese blend, baked to order.",items:[
  ["Lobster Mac & Cheese",21.50,"Fusilli in a creamy cheese blend with lobster and a baked parmesan crust.","lobster-mac","herbs"],
  ["Melody Burger Mac & Cheese",19.25,"Ground beef, caramelized onions, spinach & gorgonzola.","burger-mac","herbs"],
  ["Bacon, Cheddar & Jalapeno Mac & Cheese",17.25,"Caramelized bacon, cheddar cheese & jalapeno.","bacon-mac","steam"],
  ["Chicken Parmesan Mac & Cheese",18.25,"Chicken parmesan in a vodka sauce.","chicken-parm-mac","herbs"],
  ["Parmesan & Mushroom Mac & Cheese",17.25,"Baked parmesan and mushroom crust.","mushroom-mac","herbs"],
  ["House Mac",16.00,"Bowl. Fusilli pasta in a creamy cheese blend.","house-mac","steam"],
  ["House Mac (Cup)",12.00,"Fusilli pasta in a creamy cheese blend.","house-mac","steam"]]},
 {id:"burgers",name:"Sandwiches & Burgers",note:"Mondays: half off burgers 11–3. Thursdays: half off sandwiches 11–3.",items:[
  ["Melody Burger",20.25,"Grilled Angus beef on a pretzel bun with caramelized onions, Gorgonzola blue cheese, apple-smoked bacon, spinach & BBQ sauce. Served with fries.","melody-burger","steam"],
  ["Barbeque Burger",20.25,"","","none"],
  ["Barbeque Pulled Pork",19.25,"","","none"],
  ["Beyond Burger",18.25,"","","none"],
  ["Chikin Banh Mi",18.25,"","","none"],
  ["Fried Chicken Sandwich",19.25,"","","none"],
  ["House Burger",18.25,"","","none"],
  ["LAX Chicken",18.25,"","","none"],
  ["Philly Cheese Steak",19.25,"","","none"],
  ["Roasted Tomato Burger",20.25,"","","none"],
  ["Shrimp Po Boy",20.25,"","","none"],
  ["Smash Burger",18.25,"","","none"],
  ["Spicy Salmon",19.25,"","","none"],
  ["The Crispy Cod",18.25,"","","none"],
  ["Tuna Melt",17.00,"","","none"],
  ["Turkey Burger",18.25,"","","none"],
  ["Turkey Club",19.25,"","","none"]]},
 {id:"fries",name:"Fries",items:[
  ["Gilroy Garlic Fries",6.75,"Shoestring fries tossed with sizzling garlic & Italian herbs.","garlic-fries","herbs"],
  ["Melody Fries",5.75,"Shoestring fries, sea salt & pepper. Add cheese +$2.00","melody-fries","steam"],
  ["Onion Strings",9.75,"Fried onion strings served with jalapeño ketchup.","onion-strings","steam"],
  ["Phat Fries",7.75,"Add cheese +$2.00","phat-fries","steam"],
  ["Philly Cheese Steak Fries",17.25,"Shoestring fries topped with thinly sliced Angus steak, grilled onions, peppers, mushrooms & Swiss cheese.","philly-fries","steam"],
  ["Sweet Potato Fries",7.75,"Served with spicy aioli dipping sauce.","sweet-potato-fries","steam"]]},
 {id:"soups",name:"Soups",items:[
  ["French Onion Soup (Bowl)",16.00,"Served with grilled cheese dunker.","french-onion","steam"],
  ["French Onion Soup (Cup)",12.00,"Served with 1/2 grilled cheese dunker.","french-onion","steam"],
  ["Tomato Bisque Soup (Bowl)",16.00,"Served with grilled cheese dunker.","tomato-bisque","steam"],
  ["Tomato Bisque Soup (Cup)",12.00,"Served with 1/2 grilled cheese dunker.","tomato-bisque","steam"],
  ["Black Bean Soup (Bowl)",15.00,"Olive oil garlic toast.","black-bean-soup","steam"],
  ["Black Bean Soup (Cup)",10.75,"Olive oil garlic toast.","black-bean-soup","steam"]]},
 {id:"tt-elevated",name:"Taco Tuesday: Elevated Taco Specials",note:"Tuesdays only, 11 AM to midnight. Larger, loaded tacos, $6.99 each.",day:"Tue",only:"Tuesdays only",items:[
  ["Baja Shrimp Taco Melt",6.99,"Garlic shrimp, melted cheddar & Jack, lettuce, tomato, cilantro and jalapeño ranch, wrapped in a cheese quesadilla.","","none"],
  ["Smash Burger Taco",6.99,"Angus beef, grilled onions, cheddar & Jack, chipotle cream, lettuce, tomato, pickle and cilantro in a flour tortilla.","","none"],
  ["Sweet & Spicy Fried Chicken Taco",6.99,"Fried chicken tossed in honey hot sauce with red onion, lettuce, tomato and cilantro dressing in a flour tortilla.","","none"]]},
 {id:"tt-classics",name:"Taco Tuesday Classics",note:"Tuesdays only, 11 AM to midnight. Your Melody favorites, $4 each.",day:"Tue",only:"Tuesdays only",items:[
  ["Chicken Taco",4.00,"Onion, cilantro and lettuce.","chicken-tacos","herbs"],
  ["Steak Taco",4.00,"Carne asada, onion, cilantro and lettuce.","","none"],
  ["Carnitas Taco",4.00,"Slow-roasted pork, onion, cilantro and lettuce.","carnitas-tacos","herbs"],
  ["Dockside Fish Taco",4.00,"Crispy cod, cabbage, pico de gallo and spicy aioli.","","none"],
  ["Shrimp Taco",4.00,"Cajun shrimp, cabbage and honey jalapeño.","shrimp-tacos","herbs"],
  ["Salmon Taco",4.00,"Blackened salmon, crème de lemon and pico de gallo.","salmon-tacos","herbs"],
  ["Avocado Taco",4.00,"Panko avocado, chimichurri, cabbage and pico de gallo.","avocado-tacos","herbs"],
  ["Beyond Taco",4.00,"Black bean, pico de gallo and lettuce.","beyond-tacos","herbs"],
  ["Vegan Carnitas Taco",4.00,"Umami sauce, pineapple slaw and pico de gallo.","","none"]]},
 {id:"tacos",name:"Tacos & Burritos",note:"On Tuesdays, see Taco Tuesday above: classic tacos $4 each, elevated tacos $6.99 each.",items:[
  ["Shrimp Tacos",16.00,"2 tacos, cajun spiced shrimp sautéed with butter, garlic & onions, cabbage, cilantro, sweet honey jalapeños & spicy aioli.","shrimp-tacos","herbs"],
  ["Salmon Tacos",16.00,"2 blackened salmon with onions, cilantro, lettuce, & creme de lemon.","salmon-tacos","herbs"],
  ["Carnitas Tacos",14.00,"2 slow roasted pork topped with onions, cilantro & lettuce.","carnitas-tacos","herbs"],
  ["Chicken Tacos",13.00,"2 grilled chicken tacos, onions, cilantro, & lettuce.","chicken-tacos","herbs"],
  ["Avocado Tacos",13.00,"2 panko crusted avocado, chimichurri, onion, cilantro, tomato & cabbage.","avocado-tacos","herbs"],
  ["Beyond Tacos",14.00,"2 tacos, beyond meat, black bean, pico de gallo, & lettuce.","beyond-tacos","herbs"],
  ["Nachos",15.00,"Melted cheddar and jack, jalapenos, pico de gallo, & sour cream. + Chicken $4 · Pulled Pork $5 · Steak $6","nachos","steam"],
  ["Cheese Quesadilla",15.00,"Melted mozzarella on a flour tortilla, salsa & sour cream.","quesadilla","steam"],
  ["Carnitas Burrito",18.25,"Pulled pork, black beans, pico de gallo & shredded cheese.","carnitas-burrito","steam"],
  ["Steak Burrito",18.25,"Chopped steak, black beans, pico de gallo & shredded cheese.","steak-burrito","steam"],
  ["Chicken Burrito",17.25,"Chopped chicken, black beans, pico de gallo & shredded cheese.","chicken-burrito","steam"],
  ["Bean & Cheese Burrito",14.00,"Black beans and shredded cheese.","bean-burrito","steam"],
  ["Fish Tacos",17.00,"","","none"],
  ["Steak Tacos",14.00,"","","none"],
  ["Vegan Style Carnitas Tacos",14.00,"","","none"]]},
 {id:"salads",name:"Salads",items:[
  ["Beet",16.00,"","","none"],
  ["Classic Caesar",16.00,"","","none"],
  ["Cobb",18.25,"","","none"],
  ["Goddess",17.25,"","","none"],
  ["House Side salad",8.00,"","","none"],
  ["Melody House",15.00,"","","none"],
  ["Power Bowl",16.00,"","","none"],
  ["Side caesar salad",8.00,"","","none"],
  ["Tuna Salad",16.00,"","","none"]]},
 {id:"sliders",name:"Sliders",note:"Fridays: $4 sliders 11–3.",items:[
  ["Beef Sliders",15.00,"","","none"],
  ["Beyond Sliders",15.00,"","","none"],
  ["Chicken Sliders",15.00,"","","none"],
  ["Pulled Pork Sliders",15.00,"","","none"],
  ["Turkey Sliders",15.00,"","","none"],
  ["Vegan Style Pulled Pork Sliders",15.00,"","","none"]]},
 {id:"wraps",name:"Wraps",items:[
  ["Avocado Wrap",17.25,"","","none"],
  ["Buffalo Chicken Caesar Wrap",17.25,"","","none"],
  ["Pesto Chicken Wrap",17.25,"","","none"],
  ["Tuna Salad Wrap",16.00,"","","none"]]},
 {id:"kids",name:"Kids",items:[
  ["Chicken Strips",13.00,"","","none"],
  ["Grilled Cheese",13.00,"","","none"],
  ["Mac & Cheese",13.00,"","","none"],
  ["Mini Cheeseburger",13.00,"","","none"],
  ["Mini Fried Chicken Sandwhich",13.00,"","","none"]]},
 {id:"desserts",name:"Desserts",items:[
  ["Chocolate Chip Cookies",10.00,"","","none"],
  ["Flan",10.00,"","","none"]]},
 {id:"sides",name:"Sides",note:"Add-ons.",items:[
  ["Avocado",2.00,"","","none"],
  ["Bacon",4.00,"","","none"],
  ["Cheese",2.00,"","","none"],
  ["Side Burger Paddy",12.00,"","","none"]]}
],
drinks: [
 ["Mango Margarita",16.50,"Our Fruit Margarita made with fresh mango, tequila, lime, chili-lime rim. A Melody favorite.","mango-marg","#f6a21a"],
 ["House Margarita",16,"Tequila, fresh lime, salted rim. $8 on Taco Tuesday.","margarita","#d9e88a"],
 ["Spicy Paloma",18,"Tequila, grapefruit, lime, a little heat, salt rim.","paloma","#f7a0a0"],
 ["Old Fashioned",16,"Bourbon, bitters, orange peel, big rock.","old-fashioned","#b5651d"],
 ["Moscow Mule",16,"Vodka, ginger beer, lime, copper mug.","moscow-mule","#e8d9a0"],
 ["Espresso Martini",19,"Vodka, espresso, coffee liqueur.","espresso-martini","#3b2414"],
 ["Long Island",18,"Five spirits, cola, lemon. Top shelf $22.","long-island","#a0612a"],
 ["Michelada",9,"Cold beer, lime, spice, tajin rim.","michelada","#c2401f"],
 ["Modelo Draft",8,"Glass. Pitcher $28. Every beer on tap is in the bar menu below.","draft-beer","#e9b83a"],
 ["Mimosa",12,"Bubbles and fresh orange juice.","mimosa","#ffb347"],
 ["Well Shot",14,"Well tequila, vodka, rum, gin or whiskey. Top shelf prices are in the bar menu below.","shots","#e0c27a"],
 ["Corona",8,"Ice-cold bottle.","beer-bucket","#e9b83a"]
],
bar: [
 ["Beverages",[["Apple Juice", "$5.00"], ["Arnold Palmer", "$5.00"], ["Bottle Water", "$4.00"], ["Coffee", "$4.00"], ["Cranberry Juice", "$5.00"], ["Ginger Ale", "$4.00"], ["Ginger Beer", "$5.00"], ["Ice Tea", "$5.00"], ["Lemonade", "$5.00"], ["Orange Juice", "$5.00"], ["Pepsi", "$4.00"], ["Pepsi Zero", "$4.00"], ["Pineapple Juice", "$5.00"], ["Red Bull", "$7.00"], ["Sprite", "$4.00"], ["Topo Chico", "$5.00"]]],
 ["Bottle Beer",[["805", "$8.00"], ["Angry Orchard Cider", "$8.00"], ["Blue Moon", "$8.00"], ["Coors Light", "$7.00"], ["Corona", "$8.00"], ["Guinness", "$10.00"], ["Heineken", "$8.00"], ["Lagunitas IPA", "$8.00"], ["Miller Lite", "$7.00"], ["Modelo", "$8.00"], ["N/A Heineken Zero", "$8.00"], ["NegravModelo", "$8.00"]]],
 ["Bottle Service",[["Casamigos Repo Bottle", "$400.00"], ["Casamigos Silver Bottle", "$350.00"], ["Don Julio Anejo Bottle", "$350.00"], ["Don Julio Reposado Bottle", "$350.00"], ["Don Julio Siver Bottle", "$350.00"], ["Dusse Bottle", "$400.00"], ["Hennessy Bottle", "$400.00"], ["Jameson Bottle", "$350.00"], ["Lalo Bottle", "$400.00"], ["Ocho Reposado Bottle", "$400.00"], ["Ocho Siver Bottle", "$375.00"], ["Patron Silver Bottle", "$350.00"]]],
 ["Can Beer",[["Kyla Hard Kombucha", "$8.00"], ["Long Drink", "$8.00"], ["Nutrl Selzer", "$8.00"], ["Suntory Strawberry Seltzer", "$8.00"], ["White Claw", "$8.00"]]],
 ["Cocktails",[["Adios", "$19.00"], ["Amaretto Sour", "$16.00"], ["Aperol Spritz", "$16.00"], ["Apple Martini", "$15.00"], ["Bee's Knees", "$17.00"], ["Black Russian", "$15.00"], ["Bloody Mary", "$14.00"], ["Boiler Maker", "$16.00"], ["Brunch Champagne", "$25.00"], ["Cadillac Margarita", "$19.00"], ["Cosmo", "$16.00"], ["Dirty Martini", "$15.00"], ["French 75", "$15.00"], ["French Connection", "$20.00"], ["Fuzzy Navel", "$15.00"], ["Gimlet", "$15.00"], ["Green Tea", "$15.00"], ["Hurricane", "$19.00"], ["Infusion", "$10.00"], ["Infusion Margarita", "$15.00"], ["Irish Car Bomb", "$18.00"], ["Jager Bomb", "$17.00"], ["Jolly Rancher", "$16.00"], ["Kamikaze", "$15.00"], ["LA Water", "$19.00"], ["Lemon Drop", "$18.00"], ["Long Beach Iced Tea", "$18.00"], ["Long Island Iced Tea", "Reg $18.00 · Top Shelf $22.00"], ["Mai Tai", "$18.00"], ["Manhattan", "$17.00"], ["Margarita", "$16.00"], ["Mexican Candy Shot", "$16.00"], ["Michelada", "$9.00"], ["Midori Sour", "$15.00"], ["Mimosa", "$12.00"], ["Mind Eraser", "$15.00"], ["Mojito", "$18.00"], ["Mudslide", "$18.00"], ["Mule", "$16.00"], ["Negroni", "$16.00"], ["Old Fashioned", "$16.00"], ["Side Car", "$20.00"], ["Sweaty Whore", "$16.00"], ["Tequila Sunrise", "$16.00"], ["Tokyo Tea", "$18.00"]]],
 ["Cognac",[["Dusse Black", "$35.00"], ["Dusse VSOP", "$19.00"], ["Hennessy", "$19.00"], ["Hennessy VSOP", "$26.00"], ["Hennessy XO", "$55.00"], ["Remy 1738", "$23.00"], ["Remy VSOP", "$20.00"]]],
 ["Draft Beer",[["AV Boont Amber Ale", "Glass $9.00 · Pitcher $30.00"], ["Cali Sqeeze Draft", "Glass $10.50 · Pitcher $34.50"], ["coors light", "Glass $9.00 · Pitcher $30.00"], ["Hazy IPA Draft", "Glass $10.00 · Pitcher $33.00"], ["Light Lager Draft", "Glass $6.00 · Pitcher $24.00"], ["Lucky Blonde Ale", "$8.00"], ["Michelada", "$10.00"], ["Modelo Draft", "Glass $8.00 · Pitcher $28.00"], ["OFF SHOOT IPA Draft", "Glass $9.00 · Pitcher $30.00"], ["Pacifico", "Glass $8.00 · Pitcher $26.00"], ["special beer", "$5.00"], ["Voodoo Ranger IPA", "Glass $8.00 · Pitcher $28.00"]]],
 ["Liqueur",[["Baileys", "$15.00"], ["Campari", "$15.00"], ["Fernet", "$14.00"], ["Fire Ball", "$15.00"], ["Grand Marnier", "$18.00"]]],
 ["Melody Drinks",[["Black Irish", "$17.00"], ["Blue Ice", "$19.00"], ["Espresso Martini", "$19.00"], ["Fruit Margarita", "$16.50"], ["Lemon Drop-Fruit", "$19.00"], ["Melody Rum Punch", "$18.00"], ["Mile High Club", "$18.00"], ["Side Car-Fruit", "$20.00"], ["Southern Bell", "$19.00"], ["Spicy Paloma", "$18.00"]]],
 ["Rum",[["Bacardi", "$16.00"], ["Captain Morgan", "$16.00"], ["Diplomatico", "$16.00"], ["Malibu", "$16.00"], ["Myers Dark", "$16.00"], ["Well Rum", "$14.00"]]],
 ["Tequila",[["400 Conejos Mezcal", "$15.00"], ["Casamigos Anejo", "$19.00"], ["Casamigos Repo", "$18.00"], ["Casamigos Silver", "$17.00"], ["Casarica Blanco", "$15.00"], ["Casarica Repo", "$16.00"], ["Casarica Rosa", "$15.00"], ["Cazadores", "$15.00"], ["Centenario Repo", "$18.00"], ["Centenario Silver", "$17.00"], ["Clase Azul Gold", "$65.00"], ["Clase Azul Plato", "$26.00"], ["Clase Azul Repo", "$36.00"], ["Don Julio 1942", "$40.00"], ["Don Julio 70", "$22.00"], ["Don Julio Anejo", "$18.00"], ["Don Julio Repo", "$18.00"], ["Don Julio Silver", "$17.00"], ["Hedonistas Mezcal", "$22.10"], ["Ilegal Mezcal", "$20.80"], ["Lalo", "$18.00"], ["Ocho Reposado", "$20.00"], ["Ocho Silver", "$20.00"], ["Patron Anejo", "$26.00"], ["Patron Repo", "$23.40"], ["Patron Silver", "$17.00"], ["Well Tequila", "$14.00"]]],
 ["Vodka/Gin",[["Bombay Sapphire", "$16.00"], ["Ciroc Berry", "$20.80"], ["Deep Eddy", "$19.50"], ["Deep Eddy Lemon", "$19.50"], ["Grey Goose", "$16.00"], ["Grey Goose Berry", "$15.00"], ["Hendrick's", "$16.00"], ["Kettle One", "$15.00"], ["Tanqueray", "$15.00"], ["Titos", "$15.00"], ["Well Gin", "$14.00"], ["Well Vodka", "$14.00"]]],
 ["Whiskey",[["Angels Envy", "$16.00"], ["Angels Envy Rye", "$16.00"], ["Basil Hayden", "$18.00"], ["Buffalo Trace", "$16.00"], ["Bulliet Bourbon", "$17.00"], ["Bulliet Rey", "$18.00"], ["Crown Apple", "$16.00"], ["Crown Royal", "$16.00"], ["Elijah Craig", "$16.00"], ["Gentleman Jack", "$17.00"], ["Glenlivet", "$16.00"], ["Honey Jack", "$15.00"], ["Jack Daniels", "$15.00"], ["Jameson", "$15.00"], ["Jim Beam", "$14.00"], ["Johnny W Black", "$16.00"], ["Johnny W Red", "$15.00"], ["KNOB CREEK BOUBON", "$15.00"], ["Macallan 12", "$16.00"], ["Makers Mark", "$16.00"], ["WHISTLEPIG BOURBON", "$16.00"], ["Woodford", "$18.00"]]],
 ["Wine",[["7 Cellars Chard", "Glass $13.50 · Bottle $43.50"], ["Antinori Chard", "Glass $14.50 · Bottle $46.50"], ["Avaline Pinot Gris", "Glass $14.50 · Bottle $46.50"], ["Banshee Pinot Noir", "Glass $14.00 · Bottle $45.00"], ["Bonanza Cab", "Glass $13.50 · Bottle $43.50"], ["Bottle Wycliff", "$36.00"], ["Caymus Cab", "Glass $18.00 · Bottle $57.00"], ["Educated Guess Cab", "Glass $15.00 · Bottle $48.00"], ["J Lohr Riesling", "Glass $13.50 · Bottle $43.50"], ["Josh Merlot", "Glass $14.00 · Bottle $45.00"], ["Moet Split", "$21.00"], ["Oliver Moscato", "Glass $14.50 · Bottle $46.50"], ["Prosecco Split", "$14.00"], ["Whitehaven Sauvignon Blanc", "$13.50"], ["Wycliff", "Glass $14.50 · Bottle $46.50"]]]
],
specials: [
 {id:"halloween",holiday:"halloween",title:"Spooky Mac Night",desc:"Bacon, Cheddar & Jalapeño Mac & Cheese with a side of Phat Fries, all Halloween week.",item:"Bacon, Cheddar & Jalapeno Mac & Cheese",start:"10-20",end:"10-31",code:"BOO"},
 {id:"thanksgiving",holiday:"thanksgiving",title:"Harvest Soup & Bites",desc:"A bowl of Tomato Bisque with BBQ Rib Grilled Cheese Bites for dipping.",item:"BBQ Rib Grilled Cheese Bites",start:"11-20",end:"11-28"},
 {id:"christmas",holiday:"christmas",title:"Holiday Lobster Mac",desc:"Lobster Mac & Cheese with Gilroy Garlic Fries, the treat-yourself holiday plate.",item:"Lobster Mac & Cheese",start:"12-15",end:"12-25"},
 {id:"newyear",holiday:"newyear",title:"Countdown Wings",desc:"Lemon Pepper Wings for the table + 20% off Espresso Martinis (21+, with ID).",item:"Lemon Pepper Wings",start:"12-29",end:"01-01"},
 {id:"valentines",holiday:"valentines",title:"Date Night Tacos for Two",desc:"Shrimp Tacos and Salmon Tacos to share, plus Sweet Potato Fries.",item:"Shrimp Tacos",start:"02-07",end:"02-14"},
 {id:"stpatricks",holiday:"stpatricks",title:"Lucky Green Plate",desc:"Fried Green Beans + Chicken Pot Stickers, and 20% off Draft Beer (21+).",item:"Fried Green Beans",start:"03-14",end:"03-17"},
 {id:"cinco",holiday:"cinco",title:"Cinco Taco Fiesta",desc:"Carnitas Tacos + Nachos to share, and 20% off House Margaritas (21+).",item:"Carnitas Tacos",start:"05-01",end:"05-05"},
 {id:"july4",holiday:"july4",title:"Fourth of July Ribs",desc:"Baby Back Ribs & Fries with a side of Onion Strings for the fireworks crew.",item:"Baby Back Ribs & Fries",start:"07-01",end:"07-04"}
],
// What still needs fixing (shows on Christian HQ's red to-do list + the Prices tab). Update when it's fixed:
//   realPhotos = dishes that already have a REAL photo (keep in step with realphotos.js); every other item needs one.
//   unconfirmed = "drinks" while the drink prices are still samples, plus any item name whose price/description Melody must check.
realPhotos: ["Lemon Pepper Wings","Lobster Mac & Cheese","Melody Burger Mac & Cheese","Chicken Parmesan Mac & Cheese","Mango Margarita"],
unconfirmed: ["Melody Fries","Gilroy Garlic Fries","Lemon Pepper Wings"],
weekly: ["Happy hour 3–6 daily","Mon: half off burgers 11–3","Tue: $4 classic tacos, $6.99 elevated tacos, $8 margaritas & $12 Casamigos margs","Thu: half off sandwiches 11–3","Fri: $4 sliders 11–3"]
};
