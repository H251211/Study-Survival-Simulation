//Element References
const loading = document.getElementById("loading");  
const characterSelect = document.getElementById("characterSelect"); 
const game = document.getElementById("game");  
const drawingGame = document.getElementById("drawingGame");  
const result = document.getElementById("result");
const percent = document.getElementById("percent");
const char1 = document.getElementById("char1");
const char2 = document.getElementById("char2");
const studyNotes = document.querySelector(".studynotes");
const cardContainer = document.getElementById("cardContainer");
const notebook = document.querySelector("img.notebook");
const workspaceBackBtn = document.getElementById("workspaceBackBtn");

//Enter your name modal
const modal = document.createElement("div");   
modal.className = "modal hidden";  

//Defines the HTML structure inside the modal using template literals
modal.innerHTML = `     
  <div class="modalBox">
    <h2>Enter your name</h2>
    <input 
      type="text" 
      id="playerNameInput" 
      placeholder="Your name..." 
      autocomplete="off"
    />
    <div style="display:flex; gap:10px; justify-content:center; margin-top:10px;">
      <button id="backBtn">Back</button>
      <button id="startBtn">Start</button>
    </div>
  </div>
`;

document.body.appendChild(modal);  //Add the modal element to the actual webpage (DOM)

const playerInput = modal.querySelector("#playerNameInput"); 
const startBtn = modal.querySelector("#startBtn");
const backBtn = modal.querySelector("#backBtn"); 

//State
let playerName = "";  //Stores the player's name once they enter it in the modal
let selectedCharacter = null;  // Stores which character the player selected
let canvas, ctx;  //Will hold the canvas element for drawing, //Will hold the drawing context (The toolbox)
let drawing = false;  //Tracks whether the player is currently drawing
let physicsCards = [];  //Array that will store physics cards
let physicsRunning = false;  //Controls whether the physics game loop is currently running

// Object that tracks player scores in different states
let score = {  
  Healthy: 0,
  Fatigued: 0,
  Burnout: 0
};

//Screen switch
function showScreen(screen) {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));  // Find all elements with class "screen" and remove the "active" class 
  screen.classList.add("active");   //Add "active" class to the screen we want to show
}


//Loading
let p = 0;  //Starting progress value for loading screen
function load() {  //Controls the loading animation
  const timer = setInterval(() => {   //Run code repeatedly every 60 milliseconds
    p += 1.2;  // Increase loading progress
    if (p >= 100) {  //If loading reaches or passes 100%
      p = 100;
      clearInterval(timer);  //Stop the loading animation
      loading.classList.remove("active");
      showScreen(characterSelect);
      return;
    }

    percent.textContent = `${Math.floor(p)}%`;  
    percent.style.transform = `
      rotate(-2deg)
      translate(${Math.random() * 2}px, ${Math.random() * 2}px)
    `;
  }, 60);
}

load(); //CALL THE FUNCTION!

//Choose your character
char1.onclick = () => {  //When character 1 is clicked
  selectedCharacter = "char1";
  openModal();
};
char2.onclick = () => {
  selectedCharacter = "char2";
  openModal();  //Open the enter your name modal
};

function openModal() {  
  modal.classList.remove("hidden");  //Show the enter your name modal by removing "hidden" class
  setTimeout(() => playerInput.focus(), 100);  //Slight delay before focusing input for smooth UI effect
}

//Button Logic

//Start the simulation
startBtn.onclick = () => {  //When the Start button is clicked
  playerName = playerInput.value.trim();  //Save the player's name and remove extra spaces
  if (!playerName) return;   //If no name was entered, stop the function
  modal.classList.add("hidden");   //Hide the enter your name modal popup
  startDrawingGame();  //Start the drawing game
};

//Back to character select
backBtn.onclick = () => {  //When the Back button is clicked
  modal.classList.add("hidden");    //Hide the enter your name modal popup
  playerInput.value = "";   //Clear the input field
  showScreen(characterSelect);  //Return to the Choose your character screen
};

//Enter key support (when you press down on the enter button on your keyboard)
playerInput.addEventListener("keydown", (e) => {  //Listen for keyboard input inside the name input field
  if (e.key === "Enter") {   //Check if the Enter key was pressed
    e.preventDefault();  //Prevent default browser behaviour (like submitting a form)
    playerName = playerInput.value.trim();  //Save the player's name and remove extra spaces
    if (!playerName) return;  //If the input is empty, stop the function
    modal.classList.add("hidden");  
    startDrawingGame();  //Start the drawing game
  }
});

//Drawing game
const nextDrawingBtn = document.getElementById("nextDrawing");  //Get the "Next" button from the drawing screen
const backDrawingBtn = document.getElementById("backDrawing");  //Get the "Back" button from the drawing screen
let currentTool = "pen";  //Stores the currently selected drawing tool
let currentColor = "#111";  //Stores the current drawing colour
let isErasing = false;  //Tracks whether erase mode is active or not

const eraseBtn = document.getElementById("eraseBtn");

if (eraseBtn) {  //Check if erase button exists before adding functionality
  eraseBtn.addEventListener("click", () => {  //When erase button is clicked
    isErasing = !isErasing;   //Switch erase mode on/off
    eraseBtn.classList.toggle("active", isErasing);  // Add or remove "active" class for button styling
    
    if (canvas) {  //Only change cursor if canvas exists
      canvas.style.cursor = isErasing ? "cell" : "crosshair";   //Change cursor depending on erase mode
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {  //Wait until HTML page fully loads before running code
  document.querySelectorAll("#drawingTools button").forEach(btn => {    //Select all drawing tool buttons
    btn.addEventListener("click", () => {  //When a tool button is clicked
      document.querySelectorAll("#drawingTools button")   //Remove "active" class from all tool buttons
        .forEach(b => b.classList.remove("active")); 

      btn.classList.add("active");   //Add "active" class to selected button
      currentTool = btn.dataset.tool;   //Store selected tool from button data attribute
    });
  });

  document.querySelectorAll(".color").forEach(c => {   //Select all colour buttons
    c.addEventListener("click", () => {      //When a colour is clicked
      currentColor = c.dataset.color;  //Store selected colour from data attribute
    });
  });
});

//NEXT → go to main game
nextDrawingBtn.onclick = () => {  //When Next button is clicked
  showScreen(game);    //Show the main game screen (workspace layout)
};

// BACK → return to character select (or adjust if you prefer name modal)
backDrawingBtn.onclick = () => {  //When Back button is clicked
  showScreen(characterSelect);  //Return to character selection screen
};

function startDrawingGame() {
  showScreen(drawingGame);   //Show drawing game screen
  canvas = document.getElementById("canvas");  //Get the canvas element
  ctx = canvas.getContext("2d");  //Get 2D drawing context for canvas
  resizeCanvas();   //Resize canvas to fit screen/container
  window.addEventListener("resize", resizeCanvas);  //Resize canvas whenever browser window changes size
  canvas.addEventListener("mousedown", startDraw);  //Start drawing when mouse button is pressed
  canvas.addEventListener("mousemove", draw);    //Draw while mouse moves
  canvas.addEventListener("mouseup", stopDraw);    //Stop drawing when mouse button is released
  canvas.addEventListener("mouseleave", stopDraw);   //Stop drawing if mouse leaves canvas area
}

function resizeCanvas() {  //Function that resizes canvas to fit wrapper/container
  const wrapper = document.getElementById("drawingWrapper");  //Get canvas wrapper element
  if (!wrapper || !canvas) return;  //Stop function if wrapper or canvas doesn't exist
  canvas.width = wrapper.clientWidth;   //Set canvas width equal to wrapper width
  canvas.height = wrapper.clientHeight;    //Set canvas height equal to wrapper height
}

function getMousePos(e) {  //Function to calculate mouse position on canvas
  const rect = canvas.getBoundingClientRect();   //Get canvas position and size on screen
  return {   //Return mouse coordinates relative to canvas
    x: e.clientX - rect.left,
    y: e.clientY - rect.top
  };
}

function startDraw(e) {  
  if (!ctx) return;  //Stop if drawing context doesn't exist
  drawing = true;   //Set drawing state to true
  const pos = getMousePos(e);  //Get mouse position
  ctx.beginPath();  //Start a new drawing path
  ctx.moveTo(pos.x, pos.y);  //Move drawing starting point to mouse position
}

function draw(e) {  //Function that draws on canvas
  if (!drawing || !ctx) return;  //Stop if not currently drawing or no context exists
  const pos = getMousePos(e);  //Get current mouse position
  ctx.lineCap = "round";   //Make line edges rounded
  ctx.lineJoin = "round";  //Make line corners rounded

  //Eraser Support
  if (isErasing) {  //Check if erase mode is currently active
    ctx.globalCompositeOperation = "destination-out";  //Makes drawing remove existing content instead of adding colour
    ctx.globalAlpha = 1;  //Set eraser opacity to fully solid
    ctx.lineWidth = 20;    //Set eraser size/thickness
    ctx.strokeStyle = "#000000";    //Eraser colour
  } 

  else {  //If erase mode is NOT active
    ctx.globalCompositeOperation = "source-over";  //Normal drawing mode
    //Toolbox settings
    if (currentTool === "pen") {  //If selected tool is the pen
      ctx.globalAlpha = 1;  //Fully visible ink
      ctx.lineWidth = 3;  //Thin line size
    }
    if (currentTool === "brush") {   //If selected tool is the brush
      ctx.globalAlpha = 0.6;  //Slightly transparent effect
      ctx.lineWidth = 8;  //Medium line thickness
    }
    if (currentTool === "highlighter") {  //If selected tool is the highlighter
      ctx.globalAlpha = 0.25;  //Very transparent effect like a real highlighter
      ctx.lineWidth = 18;  //Thick line size
    }
    ctx.strokeStyle = currentColor;  //Apply selected drawing colour
  }
  ctx.lineTo(pos.x, pos.y);  //Draw line to current mouse position
  ctx.stroke();  //Render/display the line on the canvas
}

function stopDraw() {  //Function that stops the drawing action
  drawing = false;  //Set drawing state to false (user is no longer drawing)
  if (!ctx) return;  //Stop function if drawing context does not exist
  ctx.beginPath();  //Start a fresh drawing path to prevent lines connecting unexpectedly
  ctx.globalAlpha = 1;  //Reset opacity back to fully visible
  ctx.globalCompositeOperation = "source-over";  //Reset canvas mode back to normal drawing mode
}

//Study notes click system
let notesState = "desk";  //Stores the current state of the study notes
let cardsMode = false;  //Tracks whether card mode is active or not

studyNotes.addEventListener("click", () => {  //When the study notes are clicked
  const game = document.getElementById("game");  //Get the main game screen element

  //Step 1- move to the centre
  if (notesState === "desk") {  //Get the main game screen element
    notesState = "moving";  //Change state to moving
    const rect = studyNotes.getBoundingClientRect();  //Get current position and size of notes on screen
    studyNotes.style.position = "fixed";  //Change positioning so notes can move freely across screen
    studyNotes.style.top = rect.top + "px";  //Keep notes at current top position before animation starts
    studyNotes.style.left = rect.left + "px";  //Keep notes at current left position before animation starts
    document.body.appendChild(studyNotes);  //Move notes element directly into the body for proper animation
    studyNotes.getBoundingClientRect();  //Force browser to calculate layout before animation
    game.classList.add("focus-mode");  //Add visual focus effect to game background
    requestAnimationFrame(() => {  //Run animation on next browser frame
      studyNotes.style.top = "50%";  //Move notes vertically to center
      studyNotes.style.left = "50%";  //Move notes horizontally to center
      studyNotes.style.transform = "translate(-50%, -50%) scale(1.5)";  //Center notes perfectly and enlarge them
    });

    setTimeout(() => {  //Wait for animation to finish
      notesState = "centered";  //Change state to centered
    }, 900);
    return;  //Stop function here until next click
  }

  //Step 2- spawn cards
  if (notesState === "centered") {  //Check if notes are already centered
    notesState = "cards";  //Change state to cards mode
    cardsMode = true;  //Turn card mode on
    game.classList.add("cards-active");  //Add class that hides hint text and changes UI
    const rect = studyNotes.getBoundingClientRect();  //Get notes position on screen
    spawnCards(rect);  //Create/spawn cards around notes
  }
});

//Workspace back button
workspaceBackBtn.addEventListener("click", () => {  //When the workspace back button is clicked

  //Reset study notes
  notesState = "desk";  //Reset notes state back to original desk position
  cardsMode = false;  //Turn card mode off
  game.classList.remove("focus-mode");  //Remove focus effect from game screen
  game.classList.remove("cards-active");  //Remove cards-active styling/effects

  //Remove cards
  cardContainer.innerHTML = "";  //Clear all generated cards from container

  //Stop physics system
  physicsCards = [];  //Empty physics cards array
  physicsRunning = false;  //Stop physics animation loop

  //Restore study notes
  const desk = document.getElementById("desk");
  desk.appendChild(studyNotes);  //Move study notes back onto the desk
  studyNotes.style.display = "block";  //Make sure notes are visible
  studyNotes.style.position = "absolute";  //Set notes positioning back to absolute
  studyNotes.style.top = "11%";  //Restore original top position
  studyNotes.style.left = "";  //Clear left positioning
  studyNotes.style.right = "calc(50% - 250px)";  //Restore original right positioning
  studyNotes.style.width = "120px";  //Restore original size
  studyNotes.style.transform = "";  // emove transforms/animations

  //Return to draw screen
  showScreen(drawingGame);
});

///Question cards
function spawnCards(origin) {  //Function that creates/spawns question cards
  const cardsData = [  //Array containing all question card data
    {
      //Question 1
      q: "How many hours do you study per day?", //Question text
      options: [  //Answer options for the question
        { text: "0–1 hours", type: "Healthy" },
        { text: "2–4 hours", type: "Fatigued" },
        { text: "5+ hours", type: "Burnout" }
      ]
    },
    {
      //Question 2
      q: "How often do you take breaks?",
      options: [
        { text: "Always", type: "Healthy" },
        { text: "Sometimes", type: "Fatigued" },
        { text: "Never", type: "Burnout" }
      ]
    },
    {
      //Question 3
      q: "How many hours do you sleep?",
      options: [
        { text: "7–8+", type: "Healthy" },
        { text: "5–6", type: "Fatigued" },
        { text: "<5", type: "Burnout" }
      ]
    },
    {
      //Question 4
      q: "Do you feel overwhelmed?",
      options: [
        { text: "Never", type: "Healthy" },
        { text: "Sometimes", type: "Fatigued" },
        { text: "Always", type: "Burnout" }
      ]
    },
    {
      //Question 5
      q: "Burnout symptoms?",
      options: [
        { text: "Never", type: "Healthy" },
        { text: "Sometimes", type: "Fatigued" },
        { text: "Often", type: "Burnout" }
      ]
    },
    {
      //Question 6
      q: "Study balance?",
      options: [
        { text: "Balanced", type: "Healthy" },
        { text: "Okay", type: "Fatigued" },
        { text: "Unbalanced", type: "Burnout" }
      ]
    }
  ];

  //Find centre position
  const centerX = origin.left + origin.width / 2;  //Calculate horizontal center of study notes
  const centerY = origin.top + origin.height / 2;  //Calculate vertical center of study notes

  cardsData.forEach((item, i) => {   //Loop through each question card
    const card = document.createElement("div");  //Create a new div element for the card
    card.className = "note";  //Add CSS class for styling

    //Start position
    card.x = centerX;  //Store x position of card
    card.y = centerY;  //Store y position of card
    card.style.left = `${centerX}px`;  //Position card horizontally
    card.style.top = `${centerY}px`;  //Position card vertically

    //Pop effect
    card.style.transform = "scale(0.2)";  //Make card very small at start
    card.style.opacity = "0";  //Make card invisible at start

    requestAnimationFrame(() => {  //Run animation on next browser frame
      card.style.transition = "transform 0.25s ease, opacity 0.25s ease";  //Add smooth transition animation
      card.style.transform = "scale(1)";  //Scale card to normal size
      card.style.opacity = "1";  //Fade card in
    });

    //Content
    //Add question and answer buttons inside card
    card.innerHTML = `  
      <p>${item.q}</p>
      ${item.options.map(opt =>
        `<button onclick="selectAnswer(this,'${opt.type}')">${opt.text}</button>`  //Each button sends answer type when clicked
      ).join("")}
    `;

    cardContainer.appendChild(card);  //Add card to card container on page
    makeDraggable(card);  //Make card draggable/movable

    //Explosion physics
    const angle = (Math.PI * 2 * i) / cardsData.length + (Math.random() * 0.3 - 0.15);  // Calculate angle so cards spread evenly in different directions //Small randomness is added so movement feels more natural

    const speed = 12 + Math.random() * 6; //Set launch speed for the card //Randomness makes every card move differently
   
    card.vx = Math.cos(angle) * speed;  //Set horizontal velocity using cosine direction
    
    card.vy = Math.sin(angle) * speed - (14 + Math.random() * 6); //Set vertical velocity using sine direction  //Negative value pushes cards upward first before gravity pulls them down
    
    card.gravity = 0.65;  //Add gravity force so cards fall downward naturally
    
    card.bounce = 0.35;  //Controls how much cards bounce after hitting edges/floor  //Lower value = softer/more realistic bounce
    physicsCards.push(card);  //Add card to physics system array
  });
  startPhysics();  //Start physics animation/movement system
}

//Physics
function startPhysics() {   //Stop the function if physics is already running  //Prevents multiple animation loops from starting
  if (physicsRunning) return;
  physicsRunning = true;  //Mark physics as active

  function loopFrame() {  //Function that runs every animation frame
    loop();  //Update all card physics
    requestAnimationFrame(loopFrame);  //Tell the browser to run this function again  //Creates a smooth animation loop
  }
  requestAnimationFrame(loopFrame);  //Start the animation loop for the first time
}

function loop() {  //Main physics update function
  physicsCards.forEach(card => {  //Go through every physics card one by one
    if (card.dragging || card.placed) return; // Skip this card if: - the user is dragging it, - OR it has already been placed
    card.vy += card.gravity;  //Add gravity to vertical speed   //Makes the card fall downward
    card.x += card.vx;  //Move the card horizontally using velocity
    card.y += card.vy;  //Move the card vertically using velocity

    const floor = window.innerHeight - 220;  //Create a floor position near the bottom of the screen

    if (card.y > floor) {  //Check if the card hits the floor
      card.y = floor;  //Keep the card exactly on the floor
      card.vy *= -card.bounce;  //Reverse vertical movement to create bounce  //Bounce value reduces energy each bounce
    }

    if (card.x < 0) {  //Check if the card hits the left wall
      card.x = 0;  //Keep the card inside the screen
      card.vx *= -card.bounce;  //Reverse horizontal direction
    }

    if (card.x > window.innerWidth - card.offsetWidth) {  //Check if the card hits the right wall
      card.x = window.innerWidth - card.offsetWidth;  //Keep the card inside the right edge
      card.vx *= -card.bounce;  //Reverse horizontal direction
    }

    card.x = Math.max(0, Math.min(card.x, window.innerWidth - card.offsetWidth));  //Extra safety clamp:  Prevent the card from leaving the screen horizontally
    card.y = Math.min(card.y, floor);  //Prevent the card from falling below the floor
    card.style.left = card.x + "px";  //Apply the updated X position to the element
    card.style.top = card.y + "px";  //Apply the updated Y position to the element
  });
}

//Drag
function makeDraggable(el) {

  let isDown = false;  //Tracks if the mouse button is currently held down
  let offsetX = 0;  //Stores mouse offset from the element position
  let offsetY = 0;

  el.addEventListener("mousedown", e => {  //When the user presses the mouse on the element
    isDown = true;  //Mark dragging as active
    el.dragging = true;  //Tell physics system this card is being dragged
    el.placed = false;  //Mark the card as NOT placed anymore

    offsetX = e.clientX - el.x;  //Calculate how far inside the card the mouse clicked   // Prevents the card from snapping awkwardly
    offsetY = e.clientY - el.y;
  });

  document.addEventListener("mousemove", e => {  //When the mouse moves anywhere on the page
    if (!isDown) return;  //Stop if the mouse is not being held down

    el.x = e.clientX - offsetX;   //Update card position based on mouse movement
    el.y = e.clientY - offsetY;

    el.style.left = el.x + "px";  //Move the element visually on screen
    el.style.top = el.y + "px";
  });

  document.addEventListener("mouseup", () => {  //When the user releases the mouse button
    isDown = false;  //Stop dragging
    el.dragging = false;  //Tell physics system dragging is finished
    el.vx = 0;  //Remove all movement speed  // Prevents the card from flying away
    el.vy = 0;
    el.placed = true;  //Mark the card as placed
  });
}

//Answers
window.selectAnswer = function (btn, type) {  //Function that runs when a user clicks an answer button
  score[type]++;  //Add 1 point to the selected answer type  //Example: Healthy, Fatigued, or Burnout
  btn.style.background =  //Change button color depending on answer type

    type === "Healthy"  //If answer type is Healthy...green
      ? "#00ff00"

      : type === "Fatigued"  //Else if answer type is Fatigued...orange
      ? "#ff4000d1"

      : "#ff0000";  // Otherwise...red (Burnout)

  btn.parentElement.style.opacity = "0.6";  //Fade the whole question slightly   //Shows the user that it has already been answered
  btn.parentElement.style.pointerEvents = "none";  //Disable clicking the question again
  checkCompletion();  //Check if all questions have been answered
};

function checkCompletion() {
  const total = score.Healthy + score.Fatigued + score.Burnout;  //Add all answer totals together

  if (total >= 6) showResult();  //If 6 or more answers were selected   //show the final result screen
}

//Result
function showResult() {

  physicsRunning = false;  //Stop all physics movement

  const cardContainer = document.getElementById("cardContainer");   //Find the card container element

  if (cardContainer) cardContainer.innerHTML = "";   // If the container exists, remove all cards inside it
  if (studyNotes) {  //Check if study notes element exists

    studyNotes.style.display = "none";  //Hide the study notes
  }

  //Outcome logic
  let outcome = "Healthy";  //Default result is Healthy
  let bodyClass = "result-green";  //Default background color class
  let advice = "";  //Variable that stores advice HTML

  if (score.Burnout >= 3) {  //If Burnout score is 3 or higher
    outcome = "Burnout";   //Set final outcome to Burnout
    bodyClass = "result-red";   //Use red background styling

    //Recovery advice shown to the user
    advice = ` 
      <h3>Recommended Recovery Plan</h3>  
      <ul>
        <li>Take a full study break (24–48 hours)</li>
        <li>Sleep 7–9 hours consistently</li>
        <li>Reduce workload into smaller tasks</li>
        <li>Avoid long study sessions</li>
        <li>Talk to someone you trust</li>
      </ul>
    `;

  } else if (score.Fatigued >= 3) {  //Else if Fatigued score is 3 or higher
    outcome = "Fatigued";   //Set outcome to Fatigued
    bodyClass = "result-orange";  //Use orange background styling

    //Recovery advice for fatigue
    advice = `
      <h3>Balance Recovery Plan</h3>
      <ul>
        <li>Use Pomodoro breaks</li>
        <li>Take hourly breaks</li>
        <li>Sleep 6–8 hours</li>
        <li>Avoid multitasking</li>
        <li>Add light exercise</li>
      </ul>
    `;

  } else {  //Otherwise the user is Healthy
    outcome = "Healthy";  //Keep Healthy outcome
    bodyClass = "result-green";   //Use green background styling

    // Maintenance advice
    advice = `
      <h3>Maintenance Plan</h3>
      <ul>
        <li>Keep current balance</li>
        <li>Maintain breaks</li>
        <li>Keep sleep routine</li>
        <li>Avoid overload</li>
        <li>Check stress weekly</li>
      </ul>
    `;
  }

  // APPLY BACKGROUND STATE
  document.body.classList.remove("result-green", "result-orange", "result-red");  //Remove all possible result background classes
  document.body.classList.add(bodyClass);  //Add the correct background class

  const characterImg =  //Choose which character image to display
    selectedCharacter === "char1"  //If selected character is char1
      ? "Character1.png"  //Use character1 image
      : "Character2.png";  //Otherwise use character2 image

  //Screen switch
  showScreen(result);  //Switch to the result screen (show result UI)

  //Insert HTML content into the result screen
  result.innerHTML = `

   <!--Main container for the result layout-->
    <div style="
      position:relative;  /*allows child elements to be positioned inside it*/
      width:100%;  /*full width of screen*/
      height:100%;  /*full height of screen*/
      font-family:'Patrick Hand';  /*handwritten-style font*/
      overflow:hidden;  /*hides anything that goes outside container*/
    ">

      <!--CHARACTER SECTION (left side visual)-->
      <div style="
        position:absolute;  /*positioned relative to parent container*/
        left:0;  /*stick to left side*/
        top:0;  /*stick to top*/
        height:100%;  /*full height*/
        width:55%;  /*takes up left 55% of screen*/
        overflow:hidden;  /*hides image overflow*/
        pointer-events:none;  /*prevents user interaction*/
      ">
       <!-- Character image -->
        <img src="${characterImg}" style="
          position:absolute;   /*allows precise positioning*/
          top:100%;  /*starts slightly below container*/
          left:50%;  /*centers horizontally*/
          height:200%;  /*makes image large for dramatic effect*/
          transform: translate(-50%, -50%);  /*perfectly centers image*/
          object-fit: cover;  /*ensures image fills space nicely*/
        ">
      </div>

      <!--Right side content area-->
      <div class="result-content">

       <div class="note">

      <div style="margin-bottom:20px; font-size:40px;font-family:'Reign Beats', cursive;
      font-weight:normal;">
        <strong>${playerName}</strong>
      </div>

      <div style="margin-bottom:20px; font-size:35px;">
        Result: <strong>${outcome}</strong>
      </div>

        ${advice}

      </div>

      <!-- Restart button -->
      <button id="restartBtn" class="workspace-btn">
          Restart Simulation
      </button>

      </div>
    </div>
  `;

  //Safe event handler
  const restartBtn = document.getElementById("restartBtn");  //Find the restart button in the DOM
  if (restartBtn) {  //Only add click event if the button actually exists  //Prevents errors if element is missing
    restartBtn.onclick = restartSimulation;   //When button is clicked, restart the simulation
  }
}

function restartSimulation() {  //Function that fully resets the entire simulation
  score = { Healthy: 0, Fatigued: 0, Burnout: 0 };   //Reset score values back to zero

  physicsCards = [];   //Clear all physics objects (cards)
  physicsRunning = false;   //Stop physics animation loop

  const cardContainer = document.getElementById("cardContainer");   //Get the container holding all cards
  if (cardContainer) cardContainer.innerHTML = "";   //If container exists, remove all card elements inside it

  notesState = "desk";  //Reset study notes state back to default position ("desk")
  cardsMode = false;  //Disable card interaction mode

  if (studyNotes) {  //If study notes exist in DOM
    studyNotes.style.display = "block";  //Show study notes again
    const desk = document.getElementById("desk");  //Find the desk element
    if (desk) desk.appendChild(studyNotes);  //If desk exists, move study notes back into it
  }

  document.body.classList.remove("result-green", "result-orange", "result-red");   //Remove all result background styles from body

  //Reset screens
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));   //Remove "active" class from ALL screens  //Ensures no screen is still visible

  //Show loading screen again
  showScreen(loading);

  //Restart loading animation from the beginning
  restartLoading();
}

function restartLoading() {  //Function that runs the loading animation again
  let p = 0;   //Start progress at 0%

  const timer = setInterval(() => {  //Run a timer every 60ms
    p += 1.2;  //Increase progress gradually

    if (p >= 100) {  //If loading reaches 100%
      p = 100;   //Clamp value to 100%
      clearInterval(timer);   //Stop the interval timer

      loading.classList.add("active");  //Ensure loading screen is active
      showScreen(characterSelect);  //Move user to character selection screen
      return;   // Exit function
    }

    //Update percentage text on screen
    percent.textContent = `${Math.floor(p)}%`;
    //Add small jitter animation for visual effect
    percent.style.transform = `
      rotate(-2deg)
      translate(${Math.random() * 2}px, ${Math.random() * 2}px)
    `;
  }, 60);
}