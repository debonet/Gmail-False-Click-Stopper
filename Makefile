
.PHONY: test package clean validate spec-coverage

TEST_FILES ?= test/*.test.js
test:
	node --test $(TEST_FILES)

package:
	node scripts/package.js

clean:
	node scripts/clean.js

validate:
	concord validate $(ARGS)

.PHONY: spec-coverage
spec-coverage:
	concord spec-coverage $(ARGS)
