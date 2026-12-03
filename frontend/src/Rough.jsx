import React, { useEffect, useState } from "react";

const Rough = () => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const myInterval = setInterval(() => {
      console.log(count);
      setCount((p) => p + 1);
    }, 1000);
    return () => {
      clearInterval(myInterval);
    };
  }, [count]);

  return (
    <div>
      <h1>{count}</h1>
    </div>
  );
};

export default Rough;
