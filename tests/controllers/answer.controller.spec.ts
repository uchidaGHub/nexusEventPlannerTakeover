addAnswerToQuestionSpy.mockResolvedValueOnce({
  _id: validQid,
  title: "Test Question",
  text: "Test Question Text",
  tags: [],
  askedBy: "testuser",
  askDateTime: new Date(),
  views: [],
  upVotes: [],
  downVotes: [],
  answers: [validAid],
  comments: [],
  followers: [],
});

popDocSpy.mockResolvedValueOnce({
  _id: validQid,
  title: "Test Question",
  text: "Test Question Text",
  tags: [],
  askedBy: "testuser",
  askDateTime: new Date(),
  views: [],
  upVotes: [],
  downVotes: [],
  answers: [
    {
      _id: validAid,
      text: "Test Answer",
      ansBy: "testuser",
      ansDateTime: new Date(),
      comments: [],
    },
  ],
  comments: [],
  followers: [],
});

const mockQuestion = {
  _id: new mongoose.Types.ObjectId(),
  title: "Test Question",
  text: "Test Question Text",
  tags: [],
  askedBy: "testuser",
  askDateTime: new Date(),
  views: [],
  upVotes: [],
  downVotes: [],
  answers: [new mongoose.Types.ObjectId()],
  comments: [],
  followers: [],
};
