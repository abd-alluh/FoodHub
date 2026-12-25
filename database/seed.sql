\set ON_ERROR_STOP on

BEGIN;

INSERT INTO restaurants (name, cuisine, open, delivery_fee)
SELECT seed.name, seed.cuisine, seed.open, seed.delivery_fee
FROM (VALUES
    ('Napoli Brick Oven', 'Pizza', true, 25.00),
    ('Cedar & Smoke', 'Grilled', true, 20.00),
    ('Saffron Table', 'Egyptian', false, 18.00),
    ('Burger District', 'Burgers', true, 22.00),
    ('Wok & Roll', 'Asian', true, 24.00),
    ('El Hara Kitchen', 'Egyptian', true, 16.00),
    ('Levant Corner', 'Grilled', true, 20.00),
    ('Garden Plate', 'Grilled', true, 19.00)
) AS seed(name, cuisine, open, delivery_fee)
WHERE NOT EXISTS (
    SELECT 1 FROM restaurants restaurant WHERE restaurant.name = seed.name
);

CREATE TEMP TABLE seed_menu (
    restaurant_name text NOT NULL,
    name text NOT NULL,
    category text NOT NULL,
    price numeric(10, 2) NOT NULL,
    ingredients text[] NOT NULL,
    available boolean NOT NULL,
    out_of_stock_ingredients text[] NOT NULL
) ON COMMIT DROP;

INSERT INTO seed_menu VALUES
('Napoli Brick Oven', 'Margherita Pizza', 'Pizza', 180.00, ARRAY['Tomato', 'Mozzarella', 'Fresh basil'], true, ARRAY[]::text[]),
('Napoli Brick Oven', 'Chicken Alfredo Pasta', 'Pasta', 220.00, ARRAY['Chicken', 'Cream sauce', 'Parmesan'], true, ARRAY[]::text[]),
('Napoli Brick Oven', 'Truffle Mushroom Pizza', 'Pizza', 240.00, ARRAY['Mushrooms', 'Truffle oil', 'Mozzarella'], false, ARRAY['Truffle oil']),
('Napoli Brick Oven', 'Pepperoni Pizza', 'Pizza', 230.00, ARRAY['Tomato sauce', 'Mozzarella', 'Beef pepperoni'], true, ARRAY[]::text[]),
('Napoli Brick Oven', 'Four Cheese Pizza', 'Pizza', 255.00, ARRAY['Mozzarella', 'Parmesan', 'Gorgonzola', 'Ricotta'], true, ARRAY[]::text[]),
('Napoli Brick Oven', 'Pesto Chicken Pizza', 'Pizza', 245.00, ARRAY['Chicken', 'Basil pesto', 'Mozzarella'], false, ARRAY['Basil pesto']),
('Napoli Brick Oven', 'Baked Ziti', 'Pasta', 210.00, ARRAY['Penne', 'Beef ragu', 'Mozzarella'], true, ARRAY[]::text[]),
('Napoli Brick Oven', 'Seafood Linguine', 'Pasta', 295.00, ARRAY['Shrimp', 'Calamari', 'Tomato', 'Linguine'], true, ARRAY[]::text[]),
('Cedar & Smoke', 'Mixed Grill Platter', 'Grilled', 320.00, ARRAY['Chicken kofta', 'Beef kebab', 'Rice', 'Grilled vegetables'], true, ARRAY[]::text[]),
('Cedar & Smoke', 'Chicken Shish Tawook', 'Grilled', 210.00, ARRAY['Chicken', 'Yogurt marinade', 'Garlic', 'Rice'], true, ARRAY[]::text[]),
('Cedar & Smoke', 'Beef Kofta', 'Grilled', 235.00, ARRAY['Beef', 'Parsley', 'Onion', 'Baladi bread'], true, ARRAY[]::text[]),
('Cedar & Smoke', 'Lamb Chops', 'Grilled', 390.00, ARRAY['Lamb chops', 'Rosemary', 'Potatoes'], false, ARRAY['Lamb chops']),
('Cedar & Smoke', 'Grilled Halloumi', 'Grilled', 185.00, ARRAY['Halloumi', 'Tomato', 'Cucumber', 'Pita'], true, ARRAY[]::text[]),
('Cedar & Smoke', 'Smoky Chicken Wrap', 'Wraps', 175.00, ARRAY['Chicken', 'Garlic sauce', 'Pickles', 'Flatbread'], true, ARRAY[]::text[]),
('Cedar & Smoke', 'Beef Shawarma', 'Shawarma', 220.00, ARRAY['Beef', 'Tahini', 'Pickles', 'Pita'], false, ARRAY['Tahini']),
('Cedar & Smoke', 'Grilled Sea Bass', 'Seafood', 340.00, ARRAY['Sea bass', 'Lemon', 'Herbs', 'Rice'], true, ARRAY[]::text[]),
('Saffron Table', 'Chicken Molokhia', 'Egyptian', 190.00, ARRAY['Chicken', 'Molokhia', 'Garlic', 'Rice'], true, ARRAY[]::text[]),
('Saffron Table', 'Koshary Bowl', 'Egyptian', 105.00, ARRAY['Rice', 'Lentils', 'Macaroni', 'Crispy onions', 'Tomato sauce'], true, ARRAY[]::text[]),
('Saffron Table', 'Beef Hawawshi', 'Egyptian', 165.00, ARRAY['Beef', 'Baladi bread', 'Onion', 'Green pepper'], true, ARRAY[]::text[]),
('Saffron Table', 'Stuffed Pigeon', 'Egyptian', 285.00, ARRAY['Pigeon', 'Freekeh', 'Onion', 'Spices'], false, ARRAY['Pigeon']),
('Saffron Table', 'Alexandrian Liver', 'Egyptian', 155.00, ARRAY['Beef liver', 'Green pepper', 'Garlic', 'Baladi bread'], true, ARRAY[]::text[]),
('Saffron Table', 'Bamya with Beef', 'Egyptian', 205.00, ARRAY['Beef', 'Okra', 'Tomato', 'Rice'], true, ARRAY[]::text[]),
('Saffron Table', 'Fattah with Beef', 'Egyptian', 240.00, ARRAY['Beef shank', 'Rice', 'Toasted bread', 'Garlic vinegar'], false, ARRAY['Beef shank']),
('Saffron Table', 'Feteer Meshaltet', 'Egyptian', 175.00, ARRAY['Feteer pastry', 'Honey', 'White cheese'], true, ARRAY[]::text[]),
('Burger District', 'Classic Smash Burger', 'Burgers', 185.00, ARRAY['Beef patty', 'Cheddar', 'Lettuce', 'Burger bun'], true, ARRAY[]::text[]),
('Burger District', 'Mushroom Swiss Burger', 'Burgers', 220.00, ARRAY['Beef patty', 'Mushrooms', 'Swiss cheese', 'Brioche bun'], true, ARRAY[]::text[]),
('Burger District', 'Crispy Chicken Burger', 'Burgers', 175.00, ARRAY['Chicken breast', 'Lettuce', 'Pickles', 'Burger bun'], true, ARRAY[]::text[]),
('Burger District', 'BBQ Bacon Burger', 'Burgers', 245.00, ARRAY['Beef patty', 'Beef bacon', 'Cheddar', 'BBQ sauce'], false, ARRAY['BBQ sauce']),
('Burger District', 'Spicy Jalapeno Burger', 'Burgers', 205.00, ARRAY['Beef patty', 'Jalapeno', 'Pepper jack', 'Chipotle mayo'], true, ARRAY[]::text[]),
('Burger District', 'Double Cheese Burger', 'Burgers', 235.00, ARRAY['Two beef patties', 'American cheese', 'Onion', 'Burger bun'], true, ARRAY[]::text[]),
('Burger District', 'Crispy Chicken Tenders', 'Sides', 145.00, ARRAY['Chicken tenders', 'Seasoned crumb', 'Ranch dip'], false, ARRAY['Ranch dip']),
('Burger District', 'Loaded Fries', 'Sides', 125.00, ARRAY['Fries', 'Cheddar sauce', 'Spring onion'], true, ARRAY[]::text[]),
('Wok & Roll', 'Chicken Teriyaki Bowl', 'Asian', 205.00, ARRAY['Chicken', 'Teriyaki sauce', 'Rice', 'Sesame'], true, ARRAY[]::text[]),
('Wok & Roll', 'Beef Noodles', 'Noodles', 225.00, ARRAY['Beef strips', 'Egg noodles', 'Soy sauce', 'Vegetables'], true, ARRAY[]::text[]),
('Wok & Roll', 'Vegetable Spring Rolls', 'Starters', 115.00, ARRAY['Cabbage', 'Carrot', 'Spring roll pastry', 'Sweet chili dip'], true, ARRAY[]::text[]),
('Wok & Roll', 'Shrimp Fried Rice', 'Rice', 240.00, ARRAY['Shrimp', 'Rice', 'Egg', 'Spring onion'], false, ARRAY['Shrimp']),
('Wok & Roll', 'Chicken Katsu Curry', 'Asian', 230.00, ARRAY['Chicken', 'Panko crumb', 'Japanese curry', 'Rice'], true, ARRAY[]::text[]),
('Wok & Roll', 'Spicy Tofu Noodles', 'Noodles', 180.00, ARRAY['Tofu', 'Noodles', 'Chili oil', 'Pak choi'], true, ARRAY[]::text[]),
('Wok & Roll', 'Salmon Poke Bowl', 'Seafood', 285.00, ARRAY['Salmon', 'Rice', 'Avocado', 'Cucumber'], false, ARRAY['Salmon']),
('Wok & Roll', 'Pork-Free Dumplings', 'Starters', 155.00, ARRAY['Chicken', 'Cabbage', 'Ginger', 'Soy dipping sauce'], true, ARRAY[]::text[]),
('El Hara Kitchen', 'Kofta with Tahini', 'Egyptian', 185.00, ARRAY['Beef kofta', 'Tahini', 'Parsley', 'Baladi bread'], true, ARRAY[]::text[]),
('El Hara Kitchen', 'Chicken Fatta', 'Egyptian', 215.00, ARRAY['Chicken', 'Rice', 'Toasted bread', 'Garlic vinegar'], true, ARRAY[]::text[]),
('El Hara Kitchen', 'Lentil Soup', 'Soups', 75.00, ARRAY['Red lentils', 'Carrot', 'Cumin', 'Lemon'], true, ARRAY[]::text[]),
('El Hara Kitchen', 'Stuffed Vine Leaves', 'Sides', 120.00, ARRAY['Vine leaves', 'Rice', 'Tomato', 'Parsley'], false, ARRAY['Vine leaves']),
('El Hara Kitchen', 'Beef Moussaka', 'Egyptian', 175.00, ARRAY['Beef', 'Eggplant', 'Tomato sauce', 'Garlic'], true, ARRAY[]::text[]),
('El Hara Kitchen', 'Grilled Chicken Half', 'Grilled', 195.00, ARRAY['Chicken', 'Egyptian spices', 'Rice', 'Coleslaw'], true, ARRAY[]::text[]),
('El Hara Kitchen', 'Rice Pudding', 'Desserts', 65.00, ARRAY['Rice', 'Milk', 'Vanilla', 'Cinnamon'], true, ARRAY[]::text[]),
('El Hara Kitchen', 'Umm Ali', 'Desserts', 95.00, ARRAY['Puff pastry', 'Milk', 'Cream', 'Raisins'], false, ARRAY['Cream']),
('Levant Corner', 'Chicken Shawarma Saj', 'Shawarma', 175.00, ARRAY['Chicken', 'Garlic sauce', 'Pickles', 'Saj bread'], true, ARRAY[]::text[]),
('Levant Corner', 'Beef Arayes', 'Grilled', 190.00, ARRAY['Beef', 'Pita', 'Tomato', 'Parsley'], true, ARRAY[]::text[]),
('Levant Corner', 'Falafel Plate', 'Vegetarian', 115.00, ARRAY['Fava beans', 'Coriander', 'Tahini', 'Pickles'], true, ARRAY[]::text[]),
('Levant Corner', 'Lamb Mansaf', 'Grilled', 310.00, ARRAY['Lamb', 'Rice', 'Jameed yogurt', 'Almonds'], false, ARRAY['Jameed yogurt']),
('Levant Corner', 'Fattoush Salad', 'Salads', 105.00, ARRAY['Lettuce', 'Tomato', 'Cucumber', 'Toasted pita', 'Sumac'], true, ARRAY[]::text[]),
('Levant Corner', 'Hummus and Pita', 'Starters', 85.00, ARRAY['Chickpeas', 'Tahini', 'Lemon', 'Pita'], true, ARRAY[]::text[]),
('Levant Corner', 'Cheese Sambousek', 'Starters', 110.00, ARRAY['White cheese', 'Parsley', 'Pastry'], false, ARRAY['White cheese']),
('Levant Corner', 'Chicken Freekeh', 'Grilled', 220.00, ARRAY['Chicken', 'Freekeh', 'Stock', 'Toasted almonds'], true, ARRAY[]::text[]),
('Garden Plate', 'Grilled Chicken Quinoa', 'Healthy', 220.00, ARRAY['Chicken breast', 'Quinoa', 'Avocado', 'Lemon dressing'], true, ARRAY[]::text[]),
('Garden Plate', 'Falafel Power Bowl', 'Healthy', 165.00, ARRAY['Falafel', 'Quinoa', 'Cucumber', 'Tahini'], true, ARRAY[]::text[]),
('Garden Plate', 'Salmon Greens Bowl', 'Healthy', 295.00, ARRAY['Salmon', 'Spinach', 'Brown rice', 'Avocado'], false, ARRAY['Salmon']),
('Garden Plate', 'Roasted Vegetable Wrap', 'Wraps', 145.00, ARRAY['Zucchini', 'Bell pepper', 'Hummus', 'Whole wheat wrap'], true, ARRAY[]::text[]),
('Garden Plate', 'Greek Chicken Salad', 'Salads', 185.00, ARRAY['Chicken', 'Feta', 'Olives', 'Tomato', 'Lettuce'], true, ARRAY[]::text[]),
('Garden Plate', 'Lentil and Avocado Salad', 'Salads', 155.00, ARRAY['Lentils', 'Avocado', 'Tomato', 'Coriander'], true, ARRAY[]::text[]),
('Garden Plate', 'Turkey Protein Sandwich', 'Sandwiches', 175.00, ARRAY['Turkey', 'Whole grain bread', 'Lettuce', 'Mustard'], false, ARRAY['Turkey']),
('Garden Plate', 'Date and Tahini Smoothie', 'Drinks', 95.00, ARRAY['Dates', 'Milk', 'Tahini', 'Banana'], true, ARRAY[]::text[]);

INSERT INTO menu_items (name, category, price, available, restaurant_id)
SELECT seed.name, seed.category, seed.price, seed.available, restaurant.id
FROM seed_menu seed
JOIN restaurants restaurant ON restaurant.name = seed.restaurant_name
WHERE NOT EXISTS (
    SELECT 1
    FROM menu_items item
    WHERE item.restaurant_id = restaurant.id
      AND item.name = seed.name
);

INSERT INTO menu_item_ingredients (menu_item_id, ingredient, position)
SELECT item.id, ingredient.name, ingredient.position - 1
FROM seed_menu seed
JOIN restaurants restaurant ON restaurant.name = seed.restaurant_name
JOIN menu_items item ON item.restaurant_id = restaurant.id AND item.name = seed.name
CROSS JOIN LATERAL unnest(seed.ingredients) WITH ORDINALITY AS ingredient(name, position)
WHERE NOT EXISTS (
    SELECT 1
    FROM menu_item_ingredients existing
    WHERE existing.menu_item_id = item.id
      AND existing.position = ingredient.position - 1
);

INSERT INTO menu_item_out_of_stock_ingredients (menu_item_id, ingredient, position)
SELECT item.id, ingredient.name, ingredient.position - 1
FROM seed_menu seed
JOIN restaurants restaurant ON restaurant.name = seed.restaurant_name
JOIN menu_items item ON item.restaurant_id = restaurant.id AND item.name = seed.name
CROSS JOIN LATERAL unnest(seed.out_of_stock_ingredients) WITH ORDINALITY AS ingredient(name, position)
WHERE NOT EXISTS (
    SELECT 1
    FROM menu_item_out_of_stock_ingredients existing
    WHERE existing.menu_item_id = item.id
      AND existing.position = ingredient.position - 1
);

COMMIT;
