const supertest = require("supertest");
const app = require("..");
const { clearDatabase } = require("../db.connection");
const request = supertest(app);

describe("Lab Testing:", () => {
  let user = { email: "turki@gmail.com", password: "Mt123456", name: "Mohamed" };
  let token, idTodoInDB;

  beforeAll(async () => {
    await request.post("/user/signup").send(user);
    const res = await request.post("/user/login").send(user);
    token = res.body.data;
  });

  describe("Users Routes:", () => {
    it("GET /user/search should respond with the correct user with the name requested", async () => {
      const res = await request.get("/user/search").query({ name: "Mohamed" });

      expect(res.status).toBe(200);
      expect(res.body.data).toBeDefined();
      expect(res.body.data.name).toEqual("Mohamed");
    });

    it("GET /user/search with invalid name should respond with status 404 and a message", async () => {
      const res = await request.get("/user/search").query({ name: "NonExistent" });

      expect(res.status).toBe(404);
      expect(res.body.message).toMatch(/There is no user with name/);
    });
  });

  describe("Todos Routes:", () => {
    beforeAll(async () => {
      const res = await request
        .post("/todo")
        .send({ title: "My Todo" })
        .set({ authorization: token });
      idTodoInDB = res.body.data._id;
    });

    it("PATCH /todo/:id with id only should respond with status 400 and a message", async () => {
      const res = await request
        .patch(`/todo/${idTodoInDB}`)
        .send({})
        .set({ authorization: token });

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/must provide title and id to edit todo/);
    });

    it("PATCH /todo/:id with id and title should respond with status 200 and the updated todo", async () => {
      const res = await request
        .patch(`/todo/${idTodoInDB}`)
        .send({ title: "New Todo" })
        .set({ authorization: token });

      expect(res.status).toBe(200);
      expect(res.body.data.title).toEqual("New Todo");
      expect(res.body.data._id).toEqual(idTodoInDB);
    });

    it("GET /todo/user should respond with all the user's todos", async () => {
      const res = await request.get("/todo/user").set({ authorization: token });

      expect(res.status).toBe(200);
      expect(res.body.data).toBeDefined();
      expect(res.body.data).toHaveLength(1); 
      expect(res.body.data[0].title).toEqual("New Todo");
    });

    it("GET /todo/user for a user with no todos should respond with status 200 and a message", async () => {
      const newUser = { email: "Ahmed@gmail.com", password: "Mt12345", name: "Ahmed" };
      await request.post("/user/signup").send(newUser);
      const resLogin = await request.post("/user/login").send(newUser);
      const newToken = resLogin.body.data;

      const res = await request.get("/todo/user").set({ authorization: newToken });

      expect(res.status).toBe(200);
      expect(res.body.data).toBeUndefined();
      expect(res.body.message).toMatch(/Couldn't find any todos/);
    });
  });

  afterAll(async () => {
    await clearDatabase();
  });
});
