// src/App.jsx
import React, { useEffect, useState } from 'react';
import io from 'socket.io-client';
import DishCard from './components/DishCard';

// Backend base URL (change if backend runs elsewhere)
const API_BASE = 'http://localhost:4000';

export default function App() {
  // state: list of dishes
  const [dishes, setDishes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // fetch initial dishes from backend API
    async function fetchDishes() {
      try {
        setLoading(true);
        const res = await fetch(`${API_BASE}/api/dishes`);
        if (!res.ok) {
          throw new Error('Failed to fetch dishes');
        }
        const data = await res.json();
        setDishes(data);
      } catch (err) {
        console.error('Error fetching dishes:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchDishes();

    // connect to Socket.IO server for real-time updates
    const socket = io(API_BASE, { transports: ['websocket'] });

    // when server sends updated dish list
    socket.on('dishesUpdated', (updatedDishes) => {
      console.log('Socket received dishesUpdated:', updatedDishes);
      setDishes(updatedDishes);
    });

    // cleanup socket on unmount
    return () => {
      socket.disconnect();
    };
  }, []);

  // handle toggle action from a DishCard
  async function handleToggle(dishId) {
    try {
      // optimistic update: flip locally first for snappy UI
      setDishes(prev => prev.map(d => d.dishId === dishId ? { ...d, isPublished: !d.isPublished } : d));

      // call backend to persist toggle
      const res = await fetch(`${API_BASE}/api/dishes/${dishId}/toggle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      if (!res.ok) {
        // if server returned error, refetch authoritative list
        console.error('Toggle failed on server, refetching list');
        const fresh = await (await fetch(`${API_BASE}/api/dishes`)).json();
        setDishes(fresh);
      } else {
        // server will emit updated list; we also log the single updated dish response
        const updatedDish = await res.json();
        console.log('Toggled on server:', updatedDish);
      }
    } catch (err) {
      console.error('Error toggling dish:', err);
    }
  }

  return (
    <div style={{ padding: 20, fontFamily: 'Inter, Arial, sans-serif' }}>
      <h1 style={{ marginBottom: 4 }}>Dish Dashboard</h1>
      <p style={{ marginTop: 0, color: '#555' }}>Toggle publish status — updates in real-time</p>

      {loading ? (
        <div>Loading...</div>
      ) : (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
          {dishes.map(dish => (
            <DishCard key={dish.dishId} dish={dish} onToggle={() => handleToggle(dish.dishId)} />
          ))}
        </div>
      )}
    </div>
  );
}
