import React from 'react'
export default function ProductList({products}){
  return (
    <div style={{display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:12}}>
      {products.map(p=> (
        <div key={p.id} style={{border:'1px solid #ddd', padding:8}}>
          <img src={p.images[0]} style={{width:'100%', height:150, objectFit:'cover'}} />
          <h4>{p.title}</h4>
          <p>{p.description}</p>
        </div>
      ))}
    </div>
  )
}
