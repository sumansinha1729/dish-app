// src/components/DishCard.jsx
import React from 'react';

export default function DishCard({ dish, onToggle }) {
  return (
    <div style={{
      width: 240,
      border: '1px solid #e6e6e6',
      borderRadius: 8,
      padding: 12,
      boxShadow: '0 2px 6px rgba(0,0,0,0.05)'
    }}>
      <div style={{ width: '100%', height: 140, overflow: 'hidden', borderRadius: 6 }}>
        <img
          src={dish.imageUrl}
          alt={dish.dishName}
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
      </div>

      <h3 style={{ margin: '10px 0 6px' }}>{dish.dishName}</h3>

      <p style={{ margin: '0 0 12px' }}>
        Status: <strong>{dish.isPublished ? 'Published' : 'Unpublished'}</strong>
      </p>

      <button
        onClick={onToggle}
        style={{
          padding: '8px 10px',
          borderRadius: 6,
          border: 'none',
          cursor: 'pointer',
          background: dish.isPublished ? '#e74c3c' : '#2ecc71',
          color: 'white'
        }}
      >
        {dish.isPublished ? 'Unpublish' : 'Publish'}
      </button>
    </div>
  );
}
