import { connectMongo } from "@/core/database/mongo.js";
import { hash } from "bcryptjs";
import { Athlete, Club, Tournament, User } from "@/modules/shared/models.js";

const seed = async () => {
  await connectMongo();
  const club = await Club.create({ name: "Nairobi Shotokan", coaches: ["Coach Kamau"], medalStats: { gold: 0, silver: 0, bronze: 0 } });
  const [a1, a2] = await Athlete.insertMany([
    { firstName: "Amina", lastName: "Otieno", age: 16, beltRank: "Brown", weight: 54, clubId: club._id, medicalVerified: true, checkIn: true },
    { firstName: "Brian", lastName: "Mwangi", age: 17, beltRank: "Brown", weight: 56, clubId: club._id, medicalVerified: true, checkIn: true }
  ]);
  await Tournament.create({
    name: "Kenya National Karate Championship",
    venue: "Kasarani Indoor Arena",
    status: "Published",
    mats: [{ matNumber: 1, name: "Tatami 1" }, { matNumber: 2, name: "Tatami 2" }],
    categories: [{ name: "U18 Kumite -60kg", minAge: 14, maxAge: 18, minWeight: 50, maxWeight: 60, belt: "Brown" }]
  });
  const passwordHash = await hash("admin1234", 10);
  await User.findOneAndUpdate(
    { email: "admin@karate.ke" },
    { passwordHash, role: "Admin", displayName: "System Admin" },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  // Additional tournaments for testing
  await Tournament.create({
    name: "Regional Junior Championship",
    venue: "Mombasa Gym",
    status: "RegistrationOpen",
    mats: [{ matNumber: 1, name: "Tatami A" }],
    categories: [{ name: "Junior -50kg", minAge: 12, maxAge: 15, minWeight: 45, maxWeight: 50, belt: "Green" }]
  });
  await Tournament.create({
    name: "School Tournament",
    venue: "City Academy",
    status: "Published",
    mats: [{ matNumber: 1, name: "Mat 1" }],
    categories: [{ name: "U18 Kumite", minAge: 14, maxAge: 18, minWeight: 50, maxWeight: 60, belt: "Brown" }]
  });

  // Additional users: extra admin and students (Athlete role)
  const adminHash2 = await hash("admin1234", 10);
  await User.findOneAndUpdate(
    { email: "admin2@karate.ke" },
    { passwordHash: adminHash2, role: "Admin", displayName: "Test Admin" },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  const studentHash = await hash("student123", 10);
  await User.findOneAndUpdate(
    { email: "student1@school.ke" },
    { passwordHash: studentHash, role: "Athlete", displayName: "Student One" },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  await User.findOneAndUpdate(
    { email: "student2@school.ke" },
    { passwordHash: studentHash, role: "Athlete", displayName: "Student Two" },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  await User.findOneAndUpdate(
    { email: "student3@school.ke" },
    { passwordHash: studentHash, role: "Athlete", displayName: "Student Three" },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  console.log("Seeded:", a1._id.toString(), a2._id.toString());
  console.log("Additional seeded:");
  console.log("- Tournaments: Regional Junior Championship, School Tournament");
  console.log("- Users: admin@karate.ke/admin1234 (existing), admin2@karate.ke/admin1234");
  console.log("- Students: student1-3@school.ke / student123 (role: Athlete)");
  process.exit(0);
};

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
