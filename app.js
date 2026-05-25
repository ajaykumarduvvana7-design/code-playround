// Wait for the DOM to fully load before running the script (optional but good practice)
document.addEventListener('DOMContentLoaded', () => {
    console.log("app.js is successfully connected!");
    
    // You can start writing your application logic here
    const heading = document.querySelector('h1');
    heading.style.color = 'blue';
});
