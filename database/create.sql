DROP DATABASE IF EXISTS PalCompanion;
CREATE DATABASE PalCompanion;
USE PalCompanion;

CREATE TABLE Pals (
    PalID           INT AUTO_INCREMENT PRIMARY KEY ,
    PaldeckNumber   VARCHAR(5)  NOT NULL UNIQUE,
    Name            VARCHAR(25) NOT NULL UNIQUE,
    PartnerSkill    VARCHAR(50) NOT NULL
);

CREATE TABLE Types (
    TypeID          INT AUTO_INCREMENT PRIMARY KEY,
    TypeName        VARCHAR(25) NOT NULL UNIQUE
);

CREATE TABLE PalTypes (
    PalID           INT NOT NULL,
    TypeID          INT NOT NULL,
    PRIMARY KEY (PalID, TypeID),
    FOREIGN KEY (PalID) REFERENCES Pals(PalID) ON DELETE CASCADE,
    FOREIGN KEY (TypeID) REFERENCES Types(TypeID) ON DELETE RESTRICT
);

CREATE TABLE WorkSuitabilities (
    SuitabilityID   INT AUTO_INCREMENT PRIMARY KEY,
    SuitabilityName VARCHAR(25) NOT NULL UNIQUE
);

CREATE TABLE PalWorkSuitability (
    PalID           INT NOT NULL,
    SuitabilityID   INT NOT NULL,
    Level           INT NOT NULL DEFAULT 1,
    PRIMARY KEY (PalID, SuitabilityID),
    FOREIGN KEY (PalID) REFERENCES Pals(PalID) ON DELETE CASCADE,
    FOREIGN KEY (SuitabilityID) REFERENCES WorkSuitabilities(SuitabilityID) ON DELETE RESTRICT
);

CREATE TABLE ActiveSkills (
    SkillID         INT AUTO_INCREMENT PRIMARY KEY,
    SkillName       VARCHAR(25) NOT NULL UNIQUE,
    TypeID          INT NOT NULL,
    Power           INT NOT NULL DEFAULT 0,
    Cooldown        INT NOT NULL DEFAULT 0,
    FOREIGN KEY (TypeID) REFERENCES Types(TypeID) ON DELETE RESTRICT
);

CREATE TABLE PalSkills (
    PalID           INT NOT NULL,
    SkillID         INT NOT NULL,
    LearnLevel      INT NOT NULL DEFAULT 1,
    PRIMARY KEY (PalID, SkillID),
    FOREIGN KEY (PalID) REFERENCES Pals(PalID) ON DELETE  CASCADE,
    FOREIGN KEY (SkillID) REFERENCES ActiveSkills(SkillID) ON DELETE RESTRICT
);