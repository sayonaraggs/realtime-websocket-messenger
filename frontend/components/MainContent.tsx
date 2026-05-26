"use client";

import { useState } from "react";

type Item = {
  id: number;
  title: string;
  completed: boolean;
};

export default function TodoList() {
  const [items, setItems] = useState<Item[]>([]);
  const [newItem, setNewItem] = useState("");

  const addItem = () => {
    if (!newItem.trim()) return;
    setItems([
      ...items,
      { id: Date.now(), title: newItem.trim(), completed: false },
    ]);
    setNewItem("");
  };

  const toggleItem = (id: number) => {
    setItems(
      items.map((item) =>
        item.id === id ? { ...item, completed: !item.completed } : item
      )
    );
  };

  const deleteItem = (id: number) => {
    setItems(items.filter((item) => item.id !== id));
  };

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 p-8">
      <div className="max-w-md mx-auto">
        <h1 className="text-3xl font-bold mb-6 text-white">Todo List</h1>

        <div className="flex gap-2 mb-6">
          <input
            type="text"
            value={newItem}
            onChange={(e) => setNewItem(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addItem()}
            placeholder="Add a new item..."
            className="flex-1 px-4 py-2 rounded-lg bg-gray-800 border border-gray-700 text-gray-100 placeholder-gray-500 focus:outline-none focus:border-blue-500 transition-colors"
          />
          <button
            onClick={addItem}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-medium transition-colors"
          >
            Add
          </button>
        </div>

        <ul className="space-y-3">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-center gap-3 p-4 bg-gray-800 rounded-xl border border-gray-700 hover:border-gray-500 transition-colors"
            >
              <input
                type="checkbox"
                checked={item.completed}
                onChange={() => toggleItem(item.id)}
                className="w-5 h-5 accent-blue-500 cursor-pointer"
              />
              <span
                className={`flex-1 text-sm ${
                  item.completed
                    ? "line-through text-gray-500"
                    : "text-gray-100"
                }`}
              >
                {item.title}
              </span>
              <button
                onClick={() => deleteItem(item.id)}
                className="px-3 py-1 text-sm bg-red-700 hover:bg-red-600 text-white rounded-lg transition-colors"
              >
                Delete
              </button>
            </li>
          ))}
          {items.length === 0 && (
            <p className="text-center text-gray-500 py-8">
              No items yet. Add one above!
            </p>
          )}
        </ul>
      </div>
    </div>
  );
}