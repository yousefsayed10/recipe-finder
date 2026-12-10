(function () {
    "use strict";

    const PREFIX = "recipeFinder_";

    const TABLES = ["users", "recipes", "favorites"];

    function validateTable(table) {
        if (!TABLES.includes(table)) {
            throw new Error("Invalid table: " + table);
        }
    }

    function tableKey(table) {
        validateTable(table);
        return PREFIX + table;
    }

    function counterKey(table) {
        validateTable(table);
        return PREFIX + table + "_nextId";
    }

    function getAll(table) {
        const data = localStorage.getItem(tableKey(table));

        if (!data) {
            return [];
        }

        try {
            const records = JSON.parse(data);
            return Array.isArray(records) ? records : [];
        } catch (error) {
            console.error("Storage error:", error);
            return [];
        }
    }

    function saveAll(table, records) {
        localStorage.setItem(
            tableKey(table),
            JSON.stringify(records)
        );
    }

    function getById(table, id) {
        return getAll(table).find(
            record => record.id === Number(id)
        ) || null;
    }

    function getNextId(table) {
        const key = counterKey(table);
        const records = getAll(table);

        const highestId = records.reduce(
            (max, record) => Math.max(max, Number(record.id) || 0),
            0
        );

        const savedCounter =
            Number(localStorage.getItem(key)) || 1;

        const nextId = Math.max(
            savedCounter,
            highestId + 1
        );

        localStorage.setItem(key, String(nextId + 1));

        return nextId;
    }

    function insert(table, record) {
        if (!record || typeof record !== "object" ||
            Array.isArray(record)) {
            throw new TypeError("Record must be an object");
        }

        const records = getAll(table);

        const newRecord = {
            ...record,
            id: getNextId(table)
        };

        records.push(newRecord);

        saveAll(table, records);

        return newRecord;
    }

    function update(table, id, changes) {
        const records = getAll(table);

        const index = records.findIndex(
            record => record.id === Number(id)
        );

        if (index === -1) {
            return null;
        }

        records[index] = {
            ...records[index],
            ...changes,
            id: records[index].id
        };

        saveAll(table, records);

        return records[index];
    }

    function remove(table, id) {
        const records = getAll(table);

        const remaining = records.filter(
            record => record.id !== Number(id)
        );

        if (remaining.length === records.length) {
            return false;
        }

        saveAll(table, remaining);

        return true;
    }

    function find(table, predicate) {
        if (typeof predicate !== "function") {
            throw new TypeError("Predicate must be a function");
        }

        return getAll(table).filter(predicate);
    }

    function seedRecipesIfEmpty() {
        const current = getAll("recipes");
        const nextIdCounter = Number(localStorage.getItem(counterKey("recipes"))) || 1;

        if (current.length > 0 || nextIdCounter > 1) {
            return;
        }

        const starterRecipes = [
            {
                name: "Creamy Chicken Pasta",
                course: "Main Course",
                image: "chicken-pasta.jpg",
                ingredients: [
                    { name: "Penne pasta", quantity: "250 g" },
                    { name: "Chicken breast", quantity: "300 g" },
                    { name: "Heavy cream", quantity: "1 cup" }
                ],
                description: "Boil penne pasta until al dente. Sear seasoned chicken strips, stir in cream and parmesan, toss with pasta, and serve hot.",
                createdBy: 1
            },
            {
                name: "Fluffy Pancakes",
                course: "Dessert",
                image: "pancakes.jpg",
                ingredients: [
                    { name: "All-purpose flour", quantity: "1.5 cups" },
                    { name: "Milk", quantity: "1 cup" },
                    { name: "Egg", quantity: "1 large" },
                    { name: "Fresh berries", quantity: "0.5 cup" }
                ],
                description: "Whisk flour, milk, egg, baking powder, and melted butter into a batter. Cook on a lightly greased skillet until golden and top with berries.",
                createdBy: 1
            },
            {
                name: "Greek Salad",
                course: "Appetizer",
                image: "greek-salad.jpg",
                ingredients: [
                    { name: "Cucumber", quantity: "1 medium" },
                    { name: "Cherry tomatoes", quantity: "1.5 cups" },
                    { name: "Feta cheese", quantity: "120 g" }
                ],
                description: "Dice cucumber and halve cherry tomatoes. Combine with feta cheese, drizzle with olive oil and oregano, and toss gently.",
                createdBy: 1
            },
            {
                name: "Chocolate Cake",
                course: "Dessert",
                image: "chocolate-cake.jpg",
                ingredients: [
                    { name: "Cocoa powder", quantity: "0.75 cup" },
                    { name: "Sugar", quantity: "1 cup" },
                    { name: "Flour", quantity: "1.5 cups" }
                ],
                description: "Combine dry and wet ingredients until smooth. Pour into a greased cake pan and bake at 180°C until a toothpick comes out clean.",
                createdBy: 1
            },
            {
                name: "Classic Beef Burger",
                course: "Main Course",
                image: "burger.jpg",
                ingredients: [
                    { name: "Ground beef", quantity: "250 g" },
                    { name: "Burger buns", quantity: "2" },
                    { name: "Cheddar cheese", quantity: "2 slices" }
                ],
                description: "Shape beef into patties, season with salt and pepper, sear on a hot skillet, top with cheddar, and serve on toasted buns.",
                createdBy: 1
            },
            {
                name: "Crispy Fries",
                course: "Appetizer",
                image: "fries.jpg",
                ingredients: [
                    { name: "Potatoes", quantity: "4 medium" },
                    { name: "Vegetable oil", quantity: "2 cups" },
                    { name: "Salt", quantity: "1 tsp" }
                ],
                description: "Cut potatoes into even batons, soak and pat dry, fry until golden and crisp, then season immediately with salt.",
                createdBy: 1
            },
            {
                name: "Crispy Fried Chicken",
                course: "Main Course",
                image: "fried chicken.jpg",
                ingredients: [
                    { name: "Chicken pieces", quantity: "4" },
                    { name: "Flour", quantity: "1 cup" },
                    { name: "Spices", quantity: "1 tbsp" }
                ],
                description: "Coat seasoned chicken pieces in spiced flour and fry until crisp and cooked through.",
                createdBy: 1
            },
            {
                name: "Berry Cheesecake",
                course: "Dessert",
                image: "cheesecake.jpg",
                ingredients: [
                    { name: "Cream cheese", quantity: "300 g" },
                    { name: "Biscuit crust", quantity: "1 base" },
                    { name: "Berry sauce", quantity: "0.5 cup" }
                ],
                description: "Smooth cream cheese over a chilled biscuit crust, chill until set, and top with berry sauce.",
                createdBy: 1
            }
        ];

        starterRecipes.forEach(recipe => insert("recipes", recipe));
    }

    seedRecipesIfEmpty();

    window.AppStorage = Object.freeze({
        getAll,
        getById,
        insert,
        update,
        remove,
        find
    });

})();
