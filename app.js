const USERS_URL = 'https://jsonplaceholder.typicode.com/users'

async function fetchUsers(){
    try {
        const response = await fetch(USERS_URL);
        if (!response.ok) {
            throw new Error('HTTP error!');
        }
        const data = await response.json();
        console.log('JSON data:', data);
        return data;
    }   catch (error) {
        console.error('Fetch error:', error);
        return [];
    }
}

function renderUsers(users){
    users.forEach(u => displayUser(u));
}

function displayUser(user) {
    const ul = document.querySelector("#usersTable");
    const li = document.createElement("li");
    li.textContent = `${user.name} - ${user.email} `;

    // Edit button
    const editBtn = document.createElement("button");
    editBtn.textContent = "Edit";
    // Use event delegation instead of individual button handlers

    // Add event delegation to the usersTable (ul)
    const usersTable = document.querySelector("#usersTable");
    if (!usersTable.hasAttribute("data-listener")) {
        usersTable.addEventListener("click", function(event) {
            const target = event.target;
            if (target.tagName === "BUTTON") {
                const li = target.closest("li");
                if (target.textContent === "Edit") {
                    const [name, email] = li.firstChild.textContent.split(" - ");
                    const newName = prompt("Edit name:", name.trim());
                    const newEmail = prompt("Edit email:", email.trim());
                    if (newName && newEmail) {
                        li.firstChild.textContent = `${newName} - ${newEmail} `;
                    }
                } else if (target.textContent === "Delete") {
                    li.remove();
                }
            }
        });
        usersTable.setAttribute("data-listener", "true");
    }

    // Delete button
    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "Delete";
    deleteBtn.onclick = () => {
        li.remove(); // Remove the list item from the DOM
    };

    li.appendChild(editBtn);
    li.appendChild(deleteBtn);
    ul.appendChild(li);
}

async function createUser(user) {
    const resp = await fetch(USERS_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(user)
    })

    if (!resp.ok) {
        console.log("ERROR: " + resp.status)
        console.log("ERROR: " + resp.statusText)
    }

     const newUser = await resp.json();
    addUserToTable(newUser); // 👈 update table with the newly created user
    return newUser;
}

document.getElementById('userForm').addEventListener("submit", function(e) {
e.preventDefault();

const name = document.getElementById("name").value;
const email = document.getElementById("email").value;

const user = {
    name: name,
    email: email
};

createUser(user);
});

function addUserToTable(user) {
    const table = document.getElementById("usersTable");

    // Create header if table is empty
    if (table.rows.length === 0) {
        const headerRow = table.insertRow();
        headerRow.innerHTML = `
            <th>Name</th>
            <th>Email</th>
        `;
    }

    // Add new row
    const row = table.insertRow();
    row.innerHTML = `
        <td>${user.name}</td>
        <td>${user.email}</td>
    `;
}

// fetch users and render them
fetchUsers().then(renderUsers);
